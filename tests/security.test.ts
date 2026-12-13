import assert from "node:assert/strict";
import test from "node:test";
import {
  consumeRateLimit,
  escapeCqlText,
  isRepositoryAllowed,
  isTrustedOrigin,
  workflowRequestSchema,
} from "../lib/security";

test("workflow input rejects malformed and oversized values", () => {
  assert.equal(workflowRequestSchema.safeParse({ query: "x", owner: "ok", repo: "ok" }).success, false);
  assert.equal(workflowRequestSchema.safeParse({ query: "valid query", owner: "bad/owner", repo: "ok" }).success, false);
  assert.equal(workflowRequestSchema.safeParse({ query: "valid query", owner: "owner", repo: "repo" }).success, true);
});

test("repository allowlist comparison is case-insensitive and exact", () => {
  assert.equal(isRepositoryAllowed("Owner", "Repo", "owner/repo,other/demo"), true);
  assert.equal(isRepositoryAllowed("owner", "repo-copy", "owner/repo"), false);
});

test("origin must match exactly", () => {
  assert.equal(isTrustedOrigin("https://example.com", "https://example.com/api", "https://example.com"), true);
  assert.equal(isTrustedOrigin("https://evil.example", "https://example.com/api", "https://example.com"), false);
  assert.equal(isTrustedOrigin(null, "https://example.com/api", "https://example.com"), false);
});

test("CQL values are escaped", () => {
  assert.equal(escapeCqlText('a"b\\c'), 'a\\"b\\\\c');
});

test("rate limit blocks requests after the configured threshold", () => {
  const subject = `test-${crypto.randomUUID()}`;
  assert.equal(consumeRateLimit(subject, 1_000, 2, 60_000).allowed, true);
  assert.equal(consumeRateLimit(subject, 1_001, 2, 60_000).allowed, true);
  assert.equal(consumeRateLimit(subject, 1_002, 2, 60_000).allowed, false);
  assert.equal(consumeRateLimit(subject, 61_001, 2, 60_000).allowed, true);
});
