# 面向 Node.js 的 Google Cloud Print 替代方案

如果你的 Node.js 后端原先通过 Google Cloud Print 将 PDF 发送到远程打印机，可以把这套流程迁移到 CloudPrint API。后端创建打印任务，CloudPrint Agent 则运行在一台已能使用目标打印机的电脑上，由它负责将任务发送给打印机。

[查看其他语言版本](../README.md)

## 从 Google 云打印迁移需要改哪些地方

Google 云打印于 2021 年 1 月停止提供支持。迁移到 CloudPrint 时，需要更新原有的打印集成，创建新的 API 凭据，并将原来的打印机 ID 换成 CloudPrint 分配的 ID。[Google 的云打印迁移说明](https://support.google.com/chrome/a/answer/9633006?hl=zh-Hans)

## 连接打印机并安装 Node.js SDK

1. 注册或登录 CloudPrint 账号。在一台已经能给目标打印机发送任务的电脑上安装 CloudPrint Agent，将它连接到你的账号，然后确认 CloudPrint 中显示该打印机在线。
2. 使用 Node.js 22 或更高版本。在项目目录中安装 SDK。

   ```sh
   npm install @cloudprint/sdk
   ```

3. 在 CloudPrint 账号中创建 API 客户端凭据，授予 `printers:read`、`documents:write`、`print_jobs:write` 和 `print_jobs:read` 权限。将客户端密钥保存在服务端。通过 `listPrinters()` 查找目标打印机的 `printer_id`。

## 用 Node.js 远程打印 PDF

将下面的示例保存为 `print.mjs`，设置 `CLOUDPRINT_CLIENT_ID` 和 `CLOUDPRINT_CLIENT_SECRET`。先不设置 `CLOUDPRINT_PRINTER_ID`，运行 `node print.mjs` 查看打印机列表。然后将该变量设为选中的 `printer_id`，为本次打印设置唯一的 `CLOUDPRINT_PRINT_KEY`，并将待打印的 PDF 以 `document.pdf` 为文件名放到当前工作目录。再次运行 `node print.mjs` 即可提交打印任务。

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

`getPrintJob()` 返回查询时的状态，任务此时可能仍在排队。`printed` 表示操作系统的打印后台处理程序已接收文档。

如果提交任务时超时，使用相同的 `document_id` 和幂等键重试原请求。在生产环境中，请在提交任务前保存这两个值，以便安全重试。每次以打印模式启动示例时，脚本都会重新上传 PDF 并取得新的 `document_id`。

完整迁移流程和配置细节见 [CloudPrint 迁移指南（英文）](https://cloudprint.me/docs/migration/google-cloud-print/)。也可以查看 [npm 上的 Node.js SDK](https://www.npmjs.com/package/@cloudprint/sdk)。
