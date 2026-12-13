import { z } from "zod";

export const workflowRequestSchema = z.object({
  query: z.string().trim().min(2).max(200),
  owner: z.string().trim().regex(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/),
  repo: z.string().trim().regex(/^[A-Za-z0-9._-]{1,100}$/),
});

export type WorkflowRequest = z.infer<typeof workflowRequestSchema>;

export function parseAllowedRepositories(value: string | undefined): Set<string> {
  return new Set(
    (value ?? "")
      .split(",")
      .map((repository) => repository.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isRepositoryAllowed(
  owner: string,
  repo: string,
  configuredRepositories = process.env.ALLOWED_GITHUB_REPOSITORIES,
): boolean {
  const allowed = parseAllowedRepositories(configuredRepositories);
  return allowed.has(`${owner}/${repo}`.toLowerCase());
}

export function isTrustedOrigin(
  requestOrigin: string | null,
  requestUrl: string,
  configuredOrigin = process.env.APP_ORIGIN,
): boolean {
  if (!requestOrigin) return false;
  const expectedOrigin = configuredOrigin || new URL(requestUrl).origin;
  return requestOrigin === expectedOrigin;
}

export function escapeCqlText(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

export function requireConfluenceSpaceKey(
  value = process.env.CONFLUENCE_SPACE_KEY,
): string {
  if (!value || !/^[A-Za-z0-9_-]{1,255}$/.test(value)) {
    throw new Error("CONFLUENCE_SPACE_KEY is not configured correctly");
  }
  return value;
}

type RateLimitEntry = { count: number; resetAt: number };
const requests = new Map<string, RateLimitEntry>();

export function consumeRateLimit(
  subject: string,
  now = Date.now(),
  limit = 5,
  windowMs = 60_000,
): { allowed: boolean; retryAfterSeconds: number } {
  const existing = requests.get(subject);
  if (!existing || existing.resetAt <= now) {
    requests.set(subject, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
