# PrintNode alternative for Node.js

If your Node.js backend sends PDFs through PrintNode, you can move that workflow to the CloudPrint API. The server creates a print job, and CloudPrint Agent sends it to the selected printer from a computer that can already print to it.

[Read this guide in another language](../README.md#printnode)

## What changes when you migrate from PrintNode

- Replace the PrintNode API key used with HTTP Basic authentication with CloudPrint API client credentials. The SDK handles the OAuth 2.0 Client Credentials flow.
- Replace PrintNode’s `printerId` with the CloudPrint `printer_id` returned by `listPrinters()`. Store the new ID for each printer you move.
- If you send `contentType: 'pdf_base64'` and `content` to PrintNode, pass the encoded PDF as `body.document_base64` to `createPrintJobFromBase64()` in CloudPrint. [PrintNode API reference](https://www.printnode.com/en/docs/api/curl)

Pilot the change with one printer. Route each order’s print job through one service during the switch to avoid duplicate copies.

## Connect your printer and install the SDK

Create a CloudPrint account or sign in. Install CloudPrint Agent on a computer that can already print to the target printer, connect the agent to your account, and check that the printer is online. Create API client credentials with `printers:read`, `documents:write`, `print_jobs:write`, and `print_jobs:read`. Store the client secret on your server.

Run the install command in a project using Node.js 22 or later.

```sh
npm install @cloudprint/sdk
```

## Print a PDF from Node.js

Save the example as `print.mjs` and set `CLOUDPRINT_CLIENT_ID` and `CLOUDPRINT_CLIENT_SECRET`. Run `node print.mjs` with `CLOUDPRINT_PRINTER_ID` unset to list printers. Then set it to the chosen `printer_id`, assign a unique `CLOUDPRINT_PRINT_KEY` to this job, and put a small, print-ready `document.pdf` in your working directory. Run `node print.mjs` again to send the filename and Base64 data in one request.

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

Save the returned `print_job_id` and check progress with `getPrintJob()`. The job may still be pending. `printed` means the operating system’s print spooler accepted the document.

If submission times out, retry with the same key and identical payload, including the PDF contents, filename, and printer. Use a new key for an intentional additional print.

[CloudPrint migration guide](https://cloudprint.me/docs/migration/printnode/) · [Node.js SDK on npm](https://www.npmjs.com/package/@cloudprint/sdk)
