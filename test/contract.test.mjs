import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { CloudPrintClient, PRODUCTION_API } from '@cloudprint/sdk';

const api = JSON.parse(readFileSync(new URL('../contract/openapi.json', import.meta.url)));
const id = '01980000-0000-7000-8000-000000000001';
const partnerAssertion = 'fake.header.signature';
const bearer = 'fixture-token';

const cases = {
  downloadPublicAgentInstaller: [{ filename: 'CloudPrint Agent+arm64.pkg' }, 200, 'installer'],
  listPublicAgentReleases: [{}, 200],
  issueInstallationAccessToken: [{ installationId: id, body: { permissions: ['printers:read'] } }, 200],
  changePartnerManagedAccountState: [{ relationshipId: id, action: 'suspend' }, 200],
  listPartnerManagedAccounts: [{ query: { limit: 1, external_customer_id: 'a/b ?' } }, 200],
  createPartnerManagedAccount: [{
    idempotencyKey: 'customer-1',
    body: {
      external_customer_id: 'customer-1',
      name: 'Customer 1',
      permissions: ['printers:read'],
      agent_onboarding: { return_uri: 'https://example.test/return', state: 'saved-state' },
    },
  }, 201],
  listPartnerAgentEnrollments: [{ relationshipId: id, query: { limit: 3, cursor: 'next/+' } }, 200],
  createPartnerAgentEnrollment: [{
    relationshipId: id,
    idempotencyKey: 'computer-1',
    body: {
      agent_onboarding: { return_uri: 'https://example.test/return', state: 'saved-state' },
      replaces_enrollment_id: null,
    },
  }, 201],
  getPartnerManagedAccount: [{ relationshipId: id }, 200],
  getPartnerAgentEnrollment: [{ relationshipId: id, enrollmentId: id }, 200],
  revokePartnerAgentEnrollment: [{ relationshipId: id, enrollmentId: id }, 204],
  getPartnerUsage: [{ query: { period: '2026-10' } }, 200],
  listPartnerManagedAgents: [{ relationshipId: id, query: { limit: 10, cursor: 'next/+' } }, 200],
  revokePartnerManagedAgent: [{ relationshipId: id, agentId: id }, 204],
  getApiClientContext: [{}, 200],
  listAgents: [{ query: { limit: 5, cursor: null } }, 200],
  issueOAuthToken: [{
    body: { grant_type: 'client_credentials', client_id: 'account-id', client_secret: 'secret +&%', scope: 'agents:read printers:read' },
  }, 200],
  uploadDocument: [{
    body: { file: Buffer.from('^XA^XZ'), filename: 'этикетка.zpl', document_format: 'raw', document_raw_language: 'zpl' },
  }, 201],
  listPrintJobs: [{ query: { cursor: 'after + 42' } }, 200],
  createPrintJob: [{ body: { document_id: id, printer_id: id, copies: 2 }, idempotencyKey: 'order-1' }, 201],
  createPrintJobFromBase64: [{
    body: { printer_id: id, document_base64: 'XlhBXlha', document_format: 'raw', document_raw_language: 'zpl' },
  }, 201],
  createPrintJobFromUrl: [{ body: { printer_id: id, document_url: 'https://example.test/a?token=testing' } }, 201],
  getPrintJob: [{ printJobId: id }, 200],
  listPrinters: [{ query: { limit: 100 } }, 200],
};

const operations = Object.entries(api.paths).flatMap(([path, item]) =>
  Object.entries(item).map(([method, operation]) => ({ path, method, operation }))
);
assert.deepEqual(Object.keys(cases).sort(), operations.map(({ operation }) => operation.operationId).sort());

for (const { path, method, operation } of operations) {
  test(`${method.toUpperCase()} ${path}`, async () => {
    const [input, status, binary] = cases[operation.operationId];
    let received;
    let assertionContext;
    const reply = { operation: operation.operationId };
    const client = new CloudPrintClient({
      auth: { type: 'accessToken', accessToken: bearer },
      application: {
        signAssertion(context) {
          assertionContext = context;
          return partnerAssertion;
        },
      },
      async fetch(url, init) {
        assert.equal(received, undefined);
        received = new Request(url, init);
        if (binary) return new Response(binary, { status, headers: { 'content-type': 'application/octet-stream' } });
        if (status === 204) return new Response(null, { status });
        return Response.json(reply, { status });
      },
    });

    const result = await client[operation.operationId]({ ...input, requestId: 'contract-test' });
    const url = new URL(received.url);
    const route = path.replace(/\{(\w+)\}/g, (_, field) => encodeURIComponent(input[field]));
    assert.equal(url.origin, PRODUCTION_API);
    assert.equal(url.pathname, route);
    assert.deepEqual(Object.fromEntries(url.searchParams), Object.fromEntries(
      Object.entries(input.query ?? {}).filter(([, value]) => value != null).map(([key, value]) => [key, String(value)]),
    ));
    assert.equal(received.method, method.toUpperCase());
    assert.equal(received.redirect, 'manual');
    assert.equal(received.headers.get('x-request-id'), 'contract-test');
    assert.equal(received.headers.get('idempotency-key'), input.idempotencyKey ?? null);
    if (operation.security?.[0]?.BearerAuth) {
      assert.equal(received.headers.get('authorization'), `Bearer ${bearer}`);
    } else if (operation.security?.[0]?.developerApplicationAssertion) {
      assert.equal(received.headers.get('authorization'), `Bearer ${partnerAssertion}`);
      assert.equal(assertionContext.audience, PRODUCTION_API + (route.startsWith('/partner-api/') ? '/partner-api/v1' : route));
    } else {
      assert.equal(received.headers.get('authorization'), null);
    }

    const encoding = Object.keys(operation.requestBody?.content ?? {})[0];
    if (encoding === 'multipart/form-data') {
      assert.match(received.headers.get('content-type'), /^multipart\/form-data; boundary=/);
      const form = await received.formData();
      const file = form.get('file');
      assert.equal(file.name, input.body.filename);
      assert.deepEqual(Buffer.from(await file.arrayBuffer()), input.body.file);
      assert.equal(form.get('document_format'), 'raw');
      assert.equal(form.get('document_raw_language'), 'zpl');
    } else if (encoding === 'application/json') {
      assert.deepEqual(await received.json(), input.body);
    } else if (encoding === 'application/x-www-form-urlencoded') {
      const form = new URLSearchParams(await received.text());
      assert.deepEqual(Object.fromEntries(form), input.body);
    } else {
      assert.equal(received.body, null);
    }

    if (binary) {
      assert.equal(await result.text(), binary);
    } else {
      assert.deepEqual(result, status === 204 ? undefined : reply);
    }
  });
}

test('CommonJS and ES modules share the same exports', () => {
  const require = createRequire(import.meta.url);
  assert.equal(require('@cloudprint/sdk').CloudPrintClient, CloudPrintClient);
});
