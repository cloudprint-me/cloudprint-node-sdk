# Print ZPL labels from Node.js

Send a barcode label from a Node.js server to a ZPL-compatible thermal printer with `@cloudprint/sdk`. Your application prepares the ZPL commands and submits them to the CloudPrint API. CloudPrint Agent forwards the job from a computer that can already print to the target device.

[Read this guide in another language](../README.md#zpl-label-printing)

## Set up a printer for RAW ZPL

Create a CloudPrint account or sign in. Install CloudPrint Agent on the computer that can print to the target printer, connect the agent to your account, and check that both the agent and printer are online. Check the detected capabilities for any printer, including Zebra models. Its `capabilities.language_profiles` must include the language `zpl`, and `endpoint.raw_passthrough_available` must be `true`.

Create API client credentials with `printers:read`, `documents:write`, `print_jobs:write`, and `print_jobs:read`. Keep the client secret on your server. Install the SDK in a project using Node.js 22 or later.

```sh
npm install @cloudprint/sdk
```

## Print a Code 128 barcode label

1. Save the example as `print-zpl.mjs` and set `CLOUDPRINT_CLIENT_ID` and `CLOUDPRINT_CLIENT_SECRET`. Run `node print-zpl.mjs` with `CLOUDPRINT_PRINTER_ID` unset to list online ZPL printers with RAW passthrough. If the printer is missing, check the agent, print queue, and both capability fields.
2. Set `CLOUDPRINT_PRINTER_ID` to the chosen `printer_id` and `CLOUDPRINT_PRINT_KEY` to a unique idempotency key for this job. Load the label stock and run `node print-zpl.mjs` again to send one test label.

The built-in template prints `CLOUDPRINT DEMO` and a Code 128 barcode for `ORDER-1042`. It measures 800 × 400 dots, about 100 × 50 mm at 203 dpi. Adjust the dimensions and positions for different stock or printer resolutions. The script encodes the ZPL bytes as Base64 and calls `createPrintJobFromBase64()` with `document_format: 'raw'` and `document_raw_language: 'zpl'`.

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

Save `print_job_id` and check its status with `getPrintJob()`. The status `printed` means the operating system accepted the job into its print queue. Check one physical label and scan its barcode before rollout. After a submission timeout, retry with the same payload and key. Use a new key for an intentional additional print.

[Label printing guide](https://cloudprint.me/docs/guides/label-printing/) · [PDF and RAW print formats](https://cloudprint.me/docs/guides/print-formats/) · [Node.js SDK on npm](https://www.npmjs.com/package/@cloudprint/sdk)
