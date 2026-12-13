<p align="center">
  <a href="https://cloudprint.me/"><img src="https://cloudprint.me/assets/logo.svg" alt="CloudPrint" width="64" height="64"></a>
</p>

<h1 align="center">CloudPrint SDK for Node.js</h1>

<p align="center">Print PDFs and RAW labels from your server to printers connected through CloudPrint Agent.</p>

<p align="center">
  <a href="https://cloudprint.me/">CloudPrint</a> ·
  <a href="https://cloudprint.me/docs/getting-started/">Getting started</a> ·
  <a href="https://cloudprint.me/docs/api/v1/explorer/">API reference</a>
</p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/npm/@cloudprint/sdk@0.1.1/docs-images/print-flow.jpg" alt="A Node.js application sends a print job through CloudPrint to a label printer" width="640">
</p>

## Install

```sh
npm install @cloudprint/sdk
```

The SDK requires Node.js 22 or later, includes TypeScript declarations, and has no runtime dependencies. With CommonJS, use `const { CloudPrintClient } = require('@cloudprint/sdk')`.

## Guides

- [Print ZPL labels from Node.js](https://github.com/cloudprint-me/cloudprint-node-sdk/blob/main/guides/en/print-zpl-labels.md)
- [PrintNode alternative for Node.js](https://github.com/cloudprint-me/cloudprint-node-sdk/blob/main/guides/en/printnode-alternative.md)
- [Google Cloud Print alternative for Node.js](https://github.com/cloudprint-me/cloudprint-node-sdk/blob/main/guides/en/google-cloud-print-alternative.md)
- [Read the guides in your language](https://github.com/cloudprint-me/cloudprint-node-sdk/blob/main/guides/README.md)

## Before you print

<img src="https://cdn.jsdelivr.net/npm/@cloudprint/sdk@0.1.1/docs-images/agent-setup.jpg" alt="A computer connects to CloudPrint and sends jobs to its local printer" width="300">

1. Register on CloudPrint or sign in with your existing account. [Create a CloudPrint account](https://my.cloudprint.me/?mode=register).
2. Install CloudPrint Agent on a computer that can already print to your target printer. Connect the agent to your CloudPrint account and check that the printer appears online in the account panel. [Download CloudPrint Agent](https://cloudprint.me/download-agent/).
3. In the account panel, create API credentials for your Node.js server. Grant `printers:read`, `documents:write`, `print_jobs:write` and `print_jobs:read` for the PDF example below. Keep the client secret on your server.

## Supported print formats

| Format | What to send |
|---|---|
| PDF | A print-ready PDF for a document or label. |
| RAW | Printer commands in ZPL, TSPL, CPCL or ESC/POS. Set `document_format: 'raw'` and `document_raw_language` to `zpl`, `tspl`, `cpcl` or `escpos`. Use a printer that supports the chosen language. |

Convert files such as DOCX, XLSX, JPG and PNG to a print-ready PDF on your server before uploading them. The SDK can send PDF or RAW data as a multipart upload, a Base64 payload, or a public HTTPS URL.

## Send a PDF to a printer

Set `CLOUDPRINT_CLIENT_ID` and `CLOUDPRINT_CLIENT_SECRET` from your API credentials, and set `CLOUDPRINT_PRINTER_ID` to the printer you selected.

```js
import { openAsBlob } from 'node:fs';
import { CloudPrintClient } from '@cloudprint/sdk';

const cloudprint = new CloudPrintClient({
  auth: {
    type: 'clientCredentials',
    clientId: process.env.CLOUDPRINT_CLIENT_ID,
    clientSecret: process.env.CLOUDPRINT_CLIENT_SECRET,
    scopes: ['printers:read', 'documents:write', 'print_jobs:write', 'print_jobs:read'],
  },
});

const { printers } = await cloudprint.listPrinters();
console.table(printers.map(({ printer_id, name, status }) => ({ printer_id, name, status })));

const file = await openAsBlob('./packing-slip.pdf', { type: 'application/pdf' });
const { document_id } = await cloudprint.uploadDocument({
  body: { file, filename: 'packing-slip.pdf' },
});

const job = await cloudprint.createPrintJob({
  body: { printer_id: process.env.CLOUDPRINT_PRINTER_ID, document_id, intent: 'packing_slip' },
  idempotencyKey: 'order-1042-packing-slip-v1',
});

const current = await cloudprint.getPrintJob({ printJobId: job.print_job_id });
console.log(current.print_job_id, current.status);
```

Use `Blob`, `Buffer` or `Uint8Array` for multipart uploads. `openAsBlob` streams a local file and is stable from Node.js 22.17 onward.

`createPrintJobFromUrl` takes a public HTTPS `document_url`. `createPrintJobFromBase64` takes a `document_base64` string. Both need `documents:write` and `print_jobs:write`.

### Recover a print after a timeout

Before creating a job, save its payload and a unique operation key in your application. If a response is lost, send the same payload and `Idempotency-Key`. For an uploaded file, reuse its saved `document_id`. Once you have a job ID, check that job with `getPrintJob`. Use a new key for an intentional additional print.

The terminal statuses are `printed`, `failed` and `cancelled`. `printed` means the operating system's print spooler accepted the document. For a failed job, inspect `failure_reason`.

## Print for a customer

For an existing CloudPrint account, send the customer the installation link configured in Developer Portal. Verify the callback's `state` and store the returned `installation_id` against your customer's record. Instantiate a client per installation. The SDK signs an RS256 assertion and exchanges it for a short-lived access token.

```js
import { CloudPrintClient } from '@cloudprint/sdk';

const cloudprint = new CloudPrintClient({
  application: {
    clientId: process.env.CLOUDPRINT_APPLICATION_ID,
    keyId: process.env.CLOUDPRINT_KEY_ID,
    privateKey: process.env.CLOUDPRINT_PRIVATE_KEY,
  },
  auth: {
    type: 'installation',
    installationId: customer.cloudprintInstallationId,
    permissions: ['printers:read', 'documents:write', 'print_jobs:write', 'print_jobs:read'],
  },
});

const { printers } = await cloudprint.listPrinters();
```

If you already manage access tokens, use `auth: { type: 'accessToken', accessToken }`. If you sign assertions with a KMS or HSM, supply `application: { signAssertion }`. The callback receives `{ audience, operationId, signal }` and returns a fresh compact RS256 JWT for each call. Use the Developer Application's ID in `iss` and `sub`, the active key ID in `kid`, a unique `jti`, and an expiry at most five minutes after `iat`.

For Partner API, configure `application` and call the management methods directly. Creating a managed account or an Agent Enrollment requires an `idempotencyKey`. Persist that key, the request body and the onboarding `state` before calling the API. The creation response may contain a one-time `agent_onboarding_url`. Keep that URL out of logs and verify `state` on return. Use `relationship_id` for management and `installation_id` to obtain a printing token.

## Method reference

Each method accepts one options object. Use path fields such as `printJobId` directly on that object. Put query parameters in `query` and request fields in `body`. JSON fields keep their API names. To fetch the next page, send the last page's `next_cursor` as `query.cursor`. A `null` cursor marks the final page.

| Authentication and printing | Options |
|---|---|
| `issueOAuthToken` | `body` with `grant_type: 'client_credentials'`, `client_id`, `client_secret`, optional `scope` |
| `getApiClientContext` | Identify the account and authorization mode |
| `listAgents`, `listPrinters`, `listPrintJobs` | Optional `query.limit` and `query.cursor` |
| `uploadDocument` | `body.file`, optional `filename` and document format fields in `body` |
| `createPrintJob` | `body.printer_id`, `body.document_id`, optional print settings and `idempotencyKey` |
| `createPrintJobFromBase64` | `body.printer_id`, `body.document_base64`, optional print settings and `idempotencyKey` |
| `createPrintJobFromUrl` | `body.printer_id`, `body.document_url`, optional print settings and `idempotencyKey` |
| `getPrintJob` | `printJobId` |

| Developer and Partner APIs | Options |
|---|---|
| `issueInstallationAccessToken` | `installationId`, optional `body.permissions` |
| `listPartnerManagedAccounts` | Optional `query.limit`, `query.cursor` or `query.external_customer_id`. Use customer lookup without a cursor |
| `createPartnerManagedAccount` | `body` with customer and onboarding data, plus `idempotencyKey` |
| `getPartnerManagedAccount` | `relationshipId` |
| `changePartnerManagedAccountState` | `relationshipId` and `action` of `suspend`, `resume` or `close`. Closing is permanent |
| `listPartnerAgentEnrollments` | `relationshipId`, optional `query.limit` and `query.cursor` |
| `createPartnerAgentEnrollment` | `relationshipId`, `body` with onboarding data, and `idempotencyKey` |
| `getPartnerAgentEnrollment`, `revokePartnerAgentEnrollment` | `relationshipId` and `enrollmentId` |
| `listPartnerManagedAgents` | `relationshipId`, optional `query.limit` and `query.cursor` |
| `revokePartnerManagedAgent` | `relationshipId` and `agentId` |
| `getPartnerUsage` | Optional `query.period` as `YYYY-MM` in UTC |

| Agent Downloads | Options |
|---|---|
| `listPublicAgentReleases` | Get current release and installer metadata with SHA-256 checksums |
| `downloadPublicAgentInstaller` | `filename` from the catalog. Returns a streaming Fetch `Response` |

The two revocation methods return `undefined` on HTTP 204. Other methods return their JSON response, except for installer downloads. Call the downloads methods without credentials and verify the resulting file against its catalog checksum before distributing it.

## Timeouts and errors

The default API origin is `https://public-api.cloudprint.me`. Set `baseUrl: MIRROR_API` for the official `.by` mirror. In that case the SDK keeps the production RS256 audience. Custom deployments can set `assertionBaseUrl` and `partnerAudience` to match their server configuration.

The default timeout is 30 seconds. Set `timeoutMs` on the client or a request, or pass an `AbortSignal` as `signal`. The timeout and signal also apply while reading an installer response body. Provide a trusted, Fetch-compatible `fetch` implementation if you need custom transport.

The SDK caches automatically issued tokens per client and renews them before expiry. A Print API GET can refresh its token and retry once after a 401. Write requests and Partner API calls are sent once per invocation. HTTP redirects surface as errors. Pass `requestId` to send a correlation ID with an API call.

`CloudPrintError` exposes `kind`, HTTP `status`, machine-readable `code` and `error`, `requestId`, and `retryAfter` in seconds when available. Upstream messages and bodies are excluded from the error object. When using the installer stream, handle stream failures at the point where you read or save the response body.

## Examples and releases

- `examples/print.mjs` prints a small PDF and checks its status.
- `examples/managed-accounts.mjs` lists managed accounts with a Developer Application key.

If you downloaded the release archive, install it with `npm install ./cloudprint-sdk-0.1.1.tgz`.

To update the package against a new backend specification from this checkout, run `npm run generate -- ../cloudprint_backend_app/backend/app/public/openapi.json`. Review the contract changes and update the endpoint tests. Run `npm run check`, `npm test` and `npm pack` to build the installable archive.

## License

The SDK is available under the [MIT License](https://opensource.org/license/mit). The package includes the license text in `LICENSE`. Use of the CloudPrint service is governed by the [CloudPrint terms](https://cloudprint.me/docs/legal/terms/).
