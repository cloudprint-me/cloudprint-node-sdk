import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { CloudPrintClient, CloudPrintError } from '@cloudprint/sdk';

const { CLOUDPRINT_CLIENT_ID: clientId, CLOUDPRINT_CLIENT_SECRET: clientSecret } = process.env;
const [printerId, pdfPath, operationKey] = process.argv.slice(2);
if (!clientId || !clientSecret || !printerId || !pdfPath || !operationKey) {
  console.error('Set CLOUDPRINT_CLIENT_ID and CLOUDPRINT_CLIENT_SECRET.');
  console.error('Usage: node examples/print.mjs <printer-id> <file.pdf> <saved-operation-key>');
  process.exit(1);
}

const client = new CloudPrintClient({
  auth: { type: 'clientCredentials', clientId, clientSecret, scopes: ['documents:write', 'print_jobs:write', 'print_jobs:read'] },
});

try {
  const file = await readFile(pdfPath);
  let job = await client.createPrintJobFromBase64({
    body: {
      printer_id: printerId,
      document_base64: file.toString('base64'),
      document_filename: basename(pdfPath),
    },
    idempotencyKey: operationKey,
  });
  console.log('Print job', job.print_job_id);

  const terminal = new Set(['printed', 'failed', 'cancelled']);
  for (let attempt = 0; attempt < 10 && !terminal.has(job.status); attempt++) {
    await delay(2000);
    job = await client.getPrintJob({ printJobId: job.print_job_id, timeoutMs: 5000 });
  }
  console.log('Status', job.status);
  if (job.status === 'failed' || job.status === 'cancelled') process.exitCode = 1;
} catch (error) {
  if (error instanceof CloudPrintError) {
    console.error(error.message, { kind: error.kind, code: error.code, requestId: error.requestId });
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
}
