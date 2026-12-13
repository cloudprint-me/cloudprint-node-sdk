# Node.js で使える PrintNode の代替サービス

Node.js サーバーから PrintNode 経由で PDF を印刷しているなら、その処理を CloudPrint に移行できます。サーバーは CloudPrint API に印刷ジョブを登録し、対象のプリンターを使えるコンピューター上の CloudPrint Agent がジョブをプリンターに送ります。

[他の言語とガイドを見る](../README.md#printnode)

## PrintNode からの移行で変更する箇所

- **認証**　HTTP Basic 認証に使っていた PrintNode の API キーに代えて、CloudPrint で API クライアントを作成します。SDK が OAuth 2.0 のクライアントクレデンシャルフローでトークンを取得します。
- **プリンター ID**　`listPrinters()` で対象のプリンターを探し、CloudPrint の `printer_id` を保存します。PrintNode の `printerId` は引き継げません。
- **PDF の送信**　PrintNode の `contentType: 'pdf_base64'` と `content` を使っていた箇所では、`createPrintJobFromBase64()` を呼び出し、`body.document_base64` に Base64 形式の PDF を渡します。

[PrintNode の API リファレンス（英語）](https://www.printnode.com/en/docs/api/curl)

まずはプリンター 1 台で切り替えを試します。同じ注文を二重に印刷しないよう、試験中は対象の注文をどちらか一方のサービスだけに送ってください。

## Node.js から PDF を印刷する

Node.js 22 以降と CloudPrint アカウントを用意します。対象のプリンターで印刷できるコンピューターに CloudPrint Agent をインストールし、アカウントに接続します。プリンターがオンラインになっていることを確認します。API クライアントに `printers:read`、`documents:write`、`print_jobs:write`、`print_jobs:read` の権限を付与し、クライアントシークレットはサーバー側で管理してください。

```sh
npm install @cloudprint/sdk
```

1. サンプルを `print.mjs` として保存し、`CLOUDPRINT_CLIENT_ID` と `CLOUDPRINT_CLIENT_SECRET` を設定します。`CLOUDPRINT_PRINTER_ID` を設定せずに `node print.mjs` を実行すると、プリンターの一覧が表示されます。
2. 選んだプリンターの `printer_id` を `CLOUDPRINT_PRINTER_ID` に設定します。今回の印刷ジョブに固有の冪等キーを `CLOUDPRINT_PRINT_KEY` に設定し、印刷用の小さな PDF を `document.pdf` という名前で作業ディレクトリに置きます。`node print.mjs` を再度実行します。

サンプルはファイル名と Base64 形式の PDF を 1 回の API リクエストで送信し、`getPrintJob()` でその時点の状態を取得します。

```js
import { readFile } from 'node:fs/promises';
import { CloudPrintClient } from '@cloudprint/sdk';

const {
  CLOUDPRINT_CLIENT_ID: clientId,
  CLOUDPRINT_CLIENT_SECRET: clientSecret,
  CLOUDPRINT_PRINTER_ID: printerId,
  CLOUDPRINT_PRINT_KEY: printKey,
} = process.env;

const client = new CloudPrintClient({
  auth: {
    type: 'clientCredentials',
    clientId,
    clientSecret,
    scopes: ['printers:read', 'documents:write', 'print_jobs:write', 'print_jobs:read'],
  },
});

if (!printerId) {
  const { printers } = await client.listPrinters();
  console.table(printers.map(({ printer_id, name, status }) => ({ printer_id, name, status })));
} else {
  if (!printKey) throw new Error('Set CLOUDPRINT_PRINT_KEY before printing.');

  const file = await readFile('./document.pdf');
  const { print_job_id } = await client.createPrintJobFromBase64({
    body: {
      printer_id: printerId,
      document_base64: file.toString('base64'),
      document_filename: 'document.pdf',
    },
    idempotencyKey: printKey,
  });
  console.log({ print_job_id });

  const { status } = await client.getPrintJob({ printJobId: print_job_id });
  console.log({ status });
}
```

ジョブの送信がタイムアウトした場合は、PDF の内容、ファイル名、プリンターがすべて同じときに限り、同じ冪等キーでリクエストを再送します。意図的にもう一度印刷する場合は、新しいキーを使います。

`print_job_id` が返ったら、その ID を保存してジョブの状態を確認します。`pending` は処理待ちです。`printed` は OS の印刷スプーラーがジョブを受け付けた状態で、実際に用紙へ印刷されたことまでは確認できません。

- [CloudPrint の PrintNode 移行ガイド（英語）](https://cloudprint.me/docs/migration/printnode/)
- [npm で CloudPrint SDK を見る](https://www.npmjs.com/package/@cloudprint/sdk)
