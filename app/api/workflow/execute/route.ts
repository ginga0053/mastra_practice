import { NextRequest, NextResponse } from "next/server";
import { AuthFetchAuthSessionServer } from "@/lib/amplify-server-utils";
import {
  consumeRateLimit,
  isRepositoryAllowed,
  isTrustedOrigin,
  workflowRequestSchema,
} from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    if (!isTrustedOrigin(request.headers.get("origin"), request.url)) {
      return NextResponse.json({ error: "許可されていない送信元です" }, { status: 403 });
    }

    const session = await AuthFetchAuthSessionServer();
    const subject = session?.tokens?.idToken?.payload.sub;
    if (typeof subject !== "string") {
      return NextResponse.json({ error: "認証が必要です" }, { status: 401 });
    }

    const rateLimit = consumeRateLimit(subject);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "リクエストが多すぎます" },
        {
          status: 429,
          headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
        },
      );
    }

    const parsedBody = workflowRequestSchema.safeParse(await request.json());
    if (!parsedBody.success) {
      return NextResponse.json({ error: "入力値が不正です" }, { status: 400 });
    }
    const { query, owner, repo } = parsedBody.data;
    if (!isRepositoryAllowed(owner, repo)) {
      return NextResponse.json({ error: "許可されていないリポジトリです" }, { status: 403 });
    }
    // Mastraワークフローインスタンスを取得
    const { mastra } = await import("@/src/mastra");
    const workflow = mastra.getWorkflow("handsonWorkflow");

    if (!workflow) {
      throw new Error("ワークフローが見つかりません");
    }

    // ワークフローを実行
    const run = await workflow.createRun();
    const result = await run.start({
      inputData: { query, owner, repo },
    });

    // 返却メッセージとステータスを作成
    let message;
    let isSuccess;
    if (result.status === "success" && result.result.success) {
      message = "ワークフローが正常に完了しました";
      isSuccess = true;
    } else {
      message = "ワークフローを完了できませんでした";
      isSuccess = false;
    }
// Mastraワークフローの結果から必要な情報を抽出
    const workflowOutput = result.status === "success" ? result.result : null;
    const createdIssues = workflowOutput?.createdIssues || [];

    // 結果をAPIレスポンスとして返却
    return NextResponse.json({
      success: isSuccess,
      confluencePages: [{
        title: query,
        message: "要件書の検索と取得を実行しました"
      }],
      githubIssues: createdIssues,
      message: message,
      steps: result.steps ? Object.keys(result.steps).map(stepId => ({
        stepId,
        status: (result.steps as any)[stepId].status
      })) : []
    });

  } catch (error) {
    // エラーをAPIレスポンスとして返却
    return NextResponse.json(
      {
        error: "ワークフローの実行中にエラーが発生しました",
        requestId: request.headers.get("x-amzn-trace-id") ?? undefined,
      },
      { status: 500 }
    );
  }
}
