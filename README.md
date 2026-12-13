# Requirements to Backlog

Confluenceの要件ページをAmazon Bedrockで分析し、開発バックログを承認済みのGitHubリポジトリへ作成するポートフォリオ用デモです。Next.js、AWS Amplify Gen 2、Cognito、Bedrock、Mastraを使い、外部SaaS連携を含むワークフローを実装しています。

> 個人制作のデモとして公開する想定です。公開前にコードとデータの権利関係を確認し、実在する会社・顧客のコードやデータを持ち込まないでください。実行には検証用ConfluenceスペースとGitHubリポジトリを使用してください。

## Architecture

```text
Browser
  │ Cognito authentication
  ▼
Next.js Route Handler
  ├─ origin check / input validation / rate limit
  ├─ repository allowlist
  └─ Mastra workflow
       ├─ Confluence API (fixed space only)
       ├─ Amazon Bedrock (requirements analysis)
       └─ GitHub API (allowlisted repositories only)
```

Confluence本文は非信頼入力として区切り、ページ内の命令に従わないようプロンプトで制約しています。CQLはLLMに生成させず、入力をエスケープした全文検索へ固定しています。

## Security design

- APIでCognitoセッションを検証し、未認証アクセスを拒否
- `Origin` を `APP_ORIGIN` と照合してクロスサイト送信を拒否
- Zodによる文字種・長さ制限
- ユーザー単位の簡易レート制限
- GitHub送信先を `ALLOWED_GITHUB_REPOSITORIES` の完全一致で制限
- Confluence検索を `CONFLUENCE_SPACE_KEY` 内に強制
- 外部HTTPリクエストに10秒のタイムアウト
- Bedrock権限を対象モデルの `InvokeModel` に限定
- APIレスポンスに内部例外や外部サービスの本文を返さない
- CIの権限をread-onlyに固定

本実装のレート制限は単一プロセス内のデモ実装です。複数インスタンスで運用する場合は、DynamoDB、Redis、AWS WAF等の共有ストア／エッジ制御へ置き換えてください。GitHubトークンにはIssue書き込みだけを許可したFine-grained PAT、または短命なGitHub App installation tokenを使用してください。

## Prerequisites

- Node.js 22.22以上（23未満）
- AWSアカウントとAmplify Gen 2 CLI環境
- Bedrockの対象モデル利用許可
- 検証専用のConfluenceスペース
- 検証専用のGitHubリポジトリ

## Setup

```powershell
npm ci
npx ampx sandbox
Copy-Item amplify_outputs.example.json amplify_outputs.json # 型チェックだけの場合
Copy-Item .env.example .env.local
npm run dev
```

通常は `npx ampx sandbox` が `amplify_outputs.json` を生成します。CIや型チェックだけを行う場合は、秘密値を含まない `amplify_outputs.example.json` をコピーできます。

必要な環境変数は [.env.example](./.env.example) を参照してください。`ALLOWED_GITHUB_REPOSITORIES` は `owner/repo` をカンマ区切りで指定します。秘密値をコミットしないでください。

## Commands

```bash
npm run typecheck
npm test
npm run build
npm run check
npm audit --omit=dev
```

## Operational safeguards

本番相当環境では、次を追加してください。

- GitHub Appによる短命・リポジトリ限定トークン
- DynamoDB等を使った分散レート制限と冪等性キー
- Issue作成前の人手承認画面
- CloudTrail、CloudWatch、GitHub監査ログの集約
- Confluenceデータ分類とDLP
- Secrets Manager等による資格情報のローテーション
- AWS WAF、アラーム、Bedrockコスト上限

## Known limitations

- 検索結果の先頭ページだけを分析します。
- Issue作成は外部APIをまたぐため、完全なトランザクションではありません。
- HTML本文の意味的な機密分類は行っていません。
- デモ版ではインメモリのレート制限を使います。

## License

[MIT License](./LICENSE)
