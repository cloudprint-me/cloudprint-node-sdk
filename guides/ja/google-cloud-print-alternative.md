# Google Cloud Print の代替手段 — Node.js から PDF を印刷する方法

Google Cloud Print（Google クラウド プリント）を使って Node.js のバックエンドから離れた場所にあるプリンターに PDF を送っていた場合は、CloudPrint API に移行できます。サーバーが印刷ジョブを作成し、プリンターに接続できるコンピューター上の CloudPrint Agent がそのジョブをプリンターに渡します。

[ほかの言語で読む](../README.md)

## Google Cloud Print からの移行で変わること

Google Cloud Print は 2021 年 1 月にサポートを終了しました。移行するには、印刷処理を CloudPrint API に合わせて変更し、API の認証情報を新しく作成します。アプリケーションに保存しているプリンター ID も CloudPrint の ID に置き換えます。[Google の移行ガイド](https://support.google.com/chrome/a/answer/9633006?hl=ja)

## プリンターを接続して Node.js SDK をインストールする

1. CloudPrint のアカウントを作成します。すでにアカウントがあればログインしてください。対象のプリンターで印刷できるコンピューターに CloudPrint Agent をインストールし、アカウントと接続します。CloudPrint の管理画面で、プリンターがオンラインになっていることを確認します。
2. Node.js 22 以降を使います。プロジェクトのディレクトリで次のコマンドを実行します。

   ```sh
   npm install @cloudprint/sdk
   ```

3. CloudPrint の管理画面で API の認証情報を作成し、`printers:read`、`documents:write`、`print_jobs:write`、`print_jobs:read` のスコープを付与します。クライアントシークレットはサーバー側で管理してください。`listPrinters()` で対象のプリンターの `printer_id` を確認できます。

## Node.js からリモートプリンターに PDF を送る

以下のサンプルを `print.mjs` として保存し、環境変数 `CLOUDPRINT_CLIENT_ID` と `CLOUDPRINT_CLIENT_SECRET` を設定します。`CLOUDPRINT_PRINTER_ID` を設定せずに `node print.mjs` を実行すると、プリンターの一覧が表示されます。

一覧から対象の `printer_id` を選び、`CLOUDPRINT_PRINTER_ID` に設定します。印刷用の PDF を作業ディレクトリに `document.pdf` として保存し、この印刷ジョブ専用の冪等性キーを `CLOUDPRINT_PRINT_KEY` に設定します。もう一度 `node print.mjs` を実行すると、PDF が送信されます。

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
  const { document_id } = await client.uploadDocument({
    body: { file, filename: 'document.pdf' },
  });
  console.log({ document_id });

  const { print_job_id } = await client.createPrintJob({
    body: { printer_id: printerId, document_id },
    idempotencyKey: printKey,
  });
  console.log({ print_job_id });

  const { status } = await client.getPrintJob({ printJobId: print_job_id });
  console.log({ status });
}
```

`getPrintJob()` で取得できるのは、その時点でのジョブの状態です。送信直後はキューで待機していることがあります。`printed` は、OS の印刷スプーラーが文書を受け付けたことを示します。

ジョブの送信がタイムアウトした場合は、同じ `document_id` と冪等性キーを使って、同じリクエストを再送します。本番環境では、再送に備えてジョブを送信する前に両方の値を保存しておきます。プリンターを指定した状態でサンプルを実行し直すと、文書が新たにアップロードされます。

移行の手順や設定の詳細は、[CloudPrint の移行ガイド（英語）](https://cloudprint.me/docs/migration/google-cloud-print/)と [npm の Node.js SDK ページ](https://www.npmjs.com/package/@cloudprint/sdk)を参照してください。
