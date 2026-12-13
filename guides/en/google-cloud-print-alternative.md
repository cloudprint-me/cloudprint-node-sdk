# Google Cloud Print alternative for Node.js

If your Node.js backend used Google Cloud Print to send PDFs to a remote printer, you can move that workflow to the CloudPrint API. Your server creates the print job, and CloudPrint Agent sends it to the printer from a computer that can already print to it.

[Read this guide in another language](../README.md)

## What changes when you migrate

Google Cloud Print support ended in January 2021. Moving to CloudPrint means updating your print integration, creating new API credentials, and replacing your old printer IDs with CloudPrint printer IDs. [Google’s migration guidance](https://support.google.com/chrome/a/answer/9633006?hl=en)

## Connect a printer and install the Node.js SDK

1. Create a CloudPrint account or sign in. Install CloudPrint Agent on a computer that can already print to your target printer. Connect the agent to your account and check that the printer appears online.
2. Use Node.js 22 or later. Run this command in your project.

   ```sh
   npm install @cloudprint/sdk
   ```

3. Create API client credentials in your CloudPrint account with the `printers:read`, `documents:write`, `print_jobs:write`, and `print_jobs:read` scopes. Keep the client secret on your server. Use `listPrinters()` to find the CloudPrint `printer_id` for your printer.

## Print a PDF on a remote printer

Save the example as `print.mjs` and set `CLOUDPRINT_CLIENT_ID` and `CLOUDPRINT_CLIENT_SECRET`. Run `node print.mjs` with `CLOUDPRINT_PRINTER_ID` unset to list printers. Then set it to the chosen `printer_id`, choose a unique `CLOUDPRINT_PRINT_KEY` for this print job, and put a print-ready `document.pdf` in your working directory. Run `node print.mjs` again to submit the PDF.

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

The status returned by `getPrintJob()` is a snapshot. A job may still be queued when you check it. A status of `printed` means the operating system’s print spooler accepted the document.

If a job submission times out, retry that request using the same `document_id` and idempotency key. For production workflows, save both before submission so you can retry safely. Running the example again with a printer ID set uploads a new document.

For the full migration workflow and setup details, see the [CloudPrint migration guide](https://cloudprint.me/docs/migration/google-cloud-print/) and the [Node.js SDK on npm](https://www.npmjs.com/package/@cloudprint/sdk).
