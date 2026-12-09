import { readFile } from 'node:fs/promises';
import { CloudPrintClient, CloudPrintError } from '@cloudprint/sdk';

const {
  CLOUDPRINT_APPLICATION_ID: clientId,
  CLOUDPRINT_KEY_ID: keyId,
  CLOUDPRINT_PRIVATE_KEY_FILE: keyFile,
} = process.env;

if (!clientId || !keyId || !keyFile) {
  console.error('Set CLOUDPRINT_APPLICATION_ID, CLOUDPRINT_KEY_ID and CLOUDPRINT_PRIVATE_KEY_FILE.');
  process.exit(1);
}

try {
  const privateKey = await readFile(keyFile);
  const client = new CloudPrintClient({ application: { clientId, keyId, privateKey } });
  const page = await client.listPartnerManagedAccounts({ query: { limit: 50 } });
  console.table(page.data.map(({ external_customer_id, relationship_id, name, status }) =>
    ({ external_customer_id, relationship_id, name, status })));
  if (page.next_cursor) console.log('Next cursor', page.next_cursor);
} catch (error) {
  if (error instanceof CloudPrintError) {
    console.error(error.message, { kind: error.kind, code: error.code, requestId: error.requestId });
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
}
