# 用 Node.js 打印 ZPL 标签

在 Node.js 服务端用 `@cloudprint/sdk` 打印条码标签时，可以把生成好的 ZPL 指令作为 RAW 数据提交给 CloudPrint API。CloudPrint Agent 会从已配置好目标打印机的电脑把任务转发给该打印机。

[查看其他语言版本](../README.md#zpl-label-printing)

## 确认打印机支持 ZPL 和 RAW 直通

注册或登录 CloudPrint 账号，在能使用目标打印机的电脑上安装 CloudPrint Agent，并将 Agent 绑定到账号。确认 Agent 和打印机都在线。即便是 Zebra（斑马）打印机，也应以 API 返回的能力为准。`capabilities.language_profiles` 中应有 `language: 'zpl'`，同时 `endpoint.raw_passthrough_available` 应为 `true`。

创建 CloudPrint API 客户端，授予 `printers:read`、`documents:write`、`print_jobs:write` 和 `print_jobs:read` 权限。客户端密钥只保存在服务端。在 Node.js 22 或更高版本的项目中安装 SDK。

```sh
npm install @cloudprint/sdk
```

## 打印一张 Code 128 条码标签

1. 将示例保存为 `print-zpl.mjs`，设置 `CLOUDPRINT_CLIENT_ID` 和 `CLOUDPRINT_CLIENT_SECRET`。先不设置 `CLOUDPRINT_PRINTER_ID`，执行 `node print-zpl.mjs`，列出在线且支持 ZPL 和 RAW 直通的打印机。
2. 将选定的 `printer_id` 设为 `CLOUDPRINT_PRINTER_ID`，并为本次任务设置唯一的幂等键 `CLOUDPRINT_PRINT_KEY`。装好标签纸后，再执行 `node print-zpl.mjs` 打印一张测试标签。

示例内置 ZPL 模板，会打印 `CLOUDPRINT DEMO` 和内容为 `ORDER-1042` 的 Code 128 条码，无需准备本地 ZPL 文件。模板尺寸为 800 × 400 点，在 203 dpi 下约为 100 × 50 毫米。使用其他尺寸的标签纸或不同分辨率的打印机时，应调整模板尺寸和元素位置。脚本将 ZPL 字节编码为 Base64，再调用 `createPrintJobFromBase64()`，并传入 `document_format: 'raw'` 和 `document_raw_language: 'zpl'`。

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

如果没有找到目标打印机，请检查 Agent 和打印队列，再确认 ZPL 支持和 RAW 直通。提交任务后保存 `print_job_id`，用 `getPrintJob()` 查询状态。`printed` 表示操作系统的打印队列已接收任务。正式使用前，先检查实际打印效果，并试扫条码。提交超时后重试时，沿用相同的请求内容和幂等键。确实需要再打印一张时，再用新的键。

[标签打印指南（英文）](https://cloudprint.me/docs/guides/label-printing/) · [PDF 和 RAW 打印格式（英文）](https://cloudprint.me/docs/guides/print-formats/) · [npm 上的 Node.js SDK](https://www.npmjs.com/package/@cloudprint/sdk)
