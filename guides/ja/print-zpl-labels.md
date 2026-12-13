# Node.js から ZPL ラベルを印刷する方法

Node.js サーバーからバーコードラベルを印刷するには、作成済みの ZPL コマンドを CloudPrint API に RAW データとして送ります。対象のプリンターで印刷できる端末に CloudPrint Agent を入れておくと、その端末からプリンターにコマンドが渡ります。

[ほかの言語で読む](../README.md#zpl-label-printing)

## ZPL 対応プリンターを準備する

CloudPrint アカウントを作成し、CloudPrint Agent をインストールしてアカウントに接続します。Agent とプリンターがともにオンラインであることを確認してください。Zebra 製などのラベルプリンターでも、機種名だけで判断せず、CloudPrint API の `capabilities.language_profiles` に ZPL（`zpl`）が含まれ、`endpoint.raw_passthrough_available` が `true` になっていることを確認します。

サーバーには Node.js 22 以降が必要です。次のコマンドで SDK をインストールします。

```sh
npm install @cloudprint/sdk
```

`printers:read`、`documents:write`、`print_jobs:write`、`print_jobs:read` の権限で CloudPrint の API クライアントを作成します。クライアントシークレットはサーバー側で管理してください。

## Code 128 付きのテストラベルを印刷する

1. 下のコードを `print-zpl.mjs` として保存し、環境変数 `CLOUDPRINT_CLIENT_ID` と `CLOUDPRINT_CLIENT_SECRET` を設定します。
2. `CLOUDPRINT_PRINTER_ID` を設定せずに `node print-zpl.mjs` を実行します。オンラインで、ZPL と RAW パススルーに対応しているプリンターが一覧に表示されます。
3. 使うプリンターの `printer_id` を `CLOUDPRINT_PRINTER_ID` に設定します。今回の印刷に固有の冪等性キーを `CLOUDPRINT_PRINT_KEY` に設定し、`node print-zpl.mjs` をもう一度実行してテストラベルを 1 枚送ります。

サンプルの ZPL はコードに含まれているので、別途ファイルを用意する必要はありません。`CLOUDPRINT DEMO` の文字と `ORDER-1042` の Code 128 バーコードを印刷します。サイズは 800 × 400 ドットで、203 dpi では約 100 × 50 mm です。このサイズのラベル用紙をセットし、用紙サイズや解像度が異なる場合は ZPL の寸法と配置を調整してください。

`createPrintJobFromBase64()` には ZPL のバイト列を Base64 に変換して渡し、`document_format: 'raw'` と `document_raw_language: 'zpl'` を指定します。

```js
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
  const { printers } = await client.listPrinters({ query: { limit: 100 } });
  const compatible = printers.filter((printer) =>
    printer.status === 'online' &&
    printer.agent_status === 'online' &&
    printer.endpoint.raw_passthrough_available &&
    printer.capabilities.language_profiles.some(({ language }) => language === 'zpl'),
  );
  console.table(compatible.map(({ printer_id, name }) => ({ printer_id, name })));
} else {
  if (!printKey) throw new Error('Set CLOUDPRINT_PRINT_KEY before printing.');

  const zpl = [
    '^XA',
    '^PW800',
    '^LL400',
    '^FO40,50^A0N,36,36^FDCLOUDPRINT DEMO^FS',
    '^FO40,112^BY2^BCN,96,Y,N,N^FD>:ORDER-1042^FS',
    '^PQ1',
    '^XZ',
  ].join('\n');

  const { print_job_id } = await client.createPrintJobFromBase64({
    body: {
      printer_id: printerId,
      document_base64: Buffer.from(zpl, 'ascii').toString('base64'),
      document_filename: 'test-label.zpl',
      document_format: 'raw',
      document_raw_language: 'zpl',
    },
    idempotencyKey: printKey,
  });
  console.log({ print_job_id });

  const { status } = await client.getPrintJob({ printJobId: print_job_id });
  console.log({ status });
}
```

## 印刷結果を確認する

返ってきた `print_job_id` を保存し、`getPrintJob()` で状態を確認します。`printed` は OS の印刷スプーラーがジョブを受け付けた状態です。本番に組み込む前に、実際にラベルが 1 枚出力され、バーコードを読み取れることを確かめてください。

プリンターが一覧に出ない場合は、Agent の接続状態と印刷キューに加え、ZPL プロファイルと RAW パススルーの設定を確認します。送信がタイムアウトした場合は同じデータと同じキーで再試行し、意図して追加印刷する場合だけ新しいキーを使います。

- [CloudPrint でのラベル印刷（英語）](https://cloudprint.me/docs/guides/label-printing/)
- [CloudPrint で使える印刷形式（英語）](https://cloudprint.me/docs/guides/print-formats/)
- [npm の CloudPrint SDK](https://www.npmjs.com/package/@cloudprint/sdk)
