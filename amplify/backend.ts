import { defineBackend } from "@aws-amplify/backend";
import { auth } from "./auth/resource";
import { Effect, Policy, PolicyStatement } from "aws-cdk-lib/aws-iam";

const backend = defineBackend({
  auth,
});

// 認証済みユーザーのIAM Roleを取得
const authenticatedUserIamRole =
  backend.auth.resources.authenticatedUserIamRole;

// ワークフローが必要とするモデル呼び出しだけを許可する。
authenticatedUserIamRole.attachInlinePolicy(
  new Policy(backend.stack, "BedrockInvokeOnlyPolicy", {
    statements: [
      new PolicyStatement({
        effect: Effect.ALLOW,
        actions: ["bedrock:InvokeModel"],
        resources: [
          "arn:aws:bedrock:*::foundation-model/anthropic.claude-sonnet-4-6*",
          `arn:aws:bedrock:*:${backend.stack.account}:inference-profile/*`,
        ],
      }),
    ],
  }),
);
