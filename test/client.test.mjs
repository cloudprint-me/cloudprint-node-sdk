import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';
import { CloudPrintClient, CloudPrintError, MIRROR_API, PRODUCTION_API } from '@cloudprint/sdk';

const id = '0198acde-0000-7000-8000-000000000001';
const only401 = () => Response.json({ error: 'invalid_token' }, { status: 401 });
const token = value => Response.json({ access_token: value, expires_in: 900, token_type: 'Bearer' });

test('shares OAuth issuance across concurrent requests and renews after a 401 on a read', async () => {
  let issued = 0;
  const client = new CloudPrintClient({
    auth: { type: 'clientCredentials', clientId: 'account-id', clientSecret: 'secret /+%', scopes: ['printers:read'] },
    async fetch(url, init) {
      if (new URL(url).pathname === '/oauth/token') {
        assert.equal(init.headers.has('authorization'), false);
        assert.equal(init.body.get('client_secret'), 'secret /+%');
        assert.equal(init.body.get('scope'), 'printers:read');
        await delay(5);
        return token(`token-${++issued}`);
      }
      if (init.headers.get('authorization') === 'Bearer token-1') return only401();
      assert.equal(init.headers.get('authorization'), 'Bearer token-2');
      return Response.json({ printers: [], next_cursor: null });
    },
  });
  await Promise.all(Array.from({ length: 10 }, () => client.listPrinters()));
  await client.listPrinters();
  assert.equal(issued, 2);
});

test('one cancellation does not interrupt shared issuance for another request', async () => {
  const controller = new AbortController();
  const client = new CloudPrintClient({
    auth: { type: 'clientCredentials', clientId: 'account-id', clientSecret: 'secret' },
    async fetch(url) {
      if (new URL(url).pathname === '/oauth/token') {
        await delay(15);
        return token('token-shared');
      }
      return Response.json({ printers: [] });
    },
  });
  const cancelled = client.listPrinters({ signal: controller.signal });
  const other = client.listPrinters();
  controller.abort();
  await assert.rejects(cancelled, { kind: 'cancelled' });
  assert.deepEqual(await other, { printers: [] });
});

test('a 401 on a print write invalidates the token and leaves the retry to the caller', async () => {
  let issued = 0;
  const jobs = [];
  const client = new CloudPrintClient({
    auth: { type: 'clientCredentials', clientId: 'account-id', clientSecret: 'secret' },
    async fetch(url, init) {
      if (new URL(url).pathname === '/oauth/token') return token(`token-${++issued}`);
      jobs.push([init.headers.get('authorization'), init.headers.get('idempotency-key'), init.body]);
      return jobs.length === 1 ? only401() : Response.json({ print_job_id: id }, { status: 201 });
    },
  });
  const input = { idempotencyKey: 'order-42', body: { printer_id: id, document_id: id } };
  await assert.rejects(client.createPrintJob(input), { status: 401, code: 'invalid_token' });
  assert.equal(jobs.length, 1);
  assert.deepEqual(await client.createPrintJob(input), { print_job_id: id });
  assert.deepEqual(jobs, [
    ['Bearer token-1', 'order-42', JSON.stringify(input.body)],
    ['Bearer token-2', 'order-42', JSON.stringify(input.body)],
  ]);
});

test('installs RS256 authentication and uses the configured audience through the mirror', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const claims = [];
  const client = new CloudPrintClient({
    baseUrl: MIRROR_API,
    auth: { type: 'installation', installationId: id.toUpperCase(), permissions: ['printers:read'] },
    application: { clientId: 'cp_app_example', keyId: 'fixture-key', privateKey },
    async fetch(url, init) {
      assert.equal(new URL(url).origin, MIRROR_API);
      if (new URL(url).pathname === '/api/v1/printers') {
        assert.equal(init.headers.get('authorization'), 'Bearer installation-token');
        return Response.json({ printers: [] });
      }
      const [header, payload, signature] = init.headers.get('authorization').slice(7).split('.');
      assert.ok(verify('RSA-SHA256', Buffer.from(`${header}.${payload}`), publicKey, Buffer.from(signature, 'base64url')));
      assert.deepEqual(JSON.parse(Buffer.from(header, 'base64url')), { alg: 'RS256', kid: 'fixture-key' });
      claims.push(JSON.parse(Buffer.from(payload, 'base64url')));
      if (new URL(url).pathname.includes('/app-installations/')) {
        assert.deepEqual(JSON.parse(init.body), { permissions: ['printers:read'] });
        return token('installation-token');
      }
      assert.equal(init.body, undefined);
      return Response.json({ data: [], next_cursor: null });
    },
  });
  await client.listPrinters();
  await client.listPrinters();
  await client.listPartnerManagedAccounts();
  await client.listPartnerManagedAccounts();
  assert.equal(claims.length, 3);
  assert.equal(new Set(claims.map(({ jti }) => jti)).size, 3);
  assert.equal(claims[0].aud, `${PRODUCTION_API}/developer-api/v1/app-installations/${id}/access-tokens`);
  assert.ok(claims.slice(1).every(({ aud }) => aud === `${PRODUCTION_API}/partner-api/v1`));
  assert.ok(claims.every(({ iss, sub, iat, exp }) => iss === 'cp_app_example' && sub === iss && exp - iat === 120));
});

test('exposes API error codes, retry-after and request ID without raw upstream data', async () => {
  const client = new CloudPrintClient({
    fetch: async () => Response.json({
      error: 'rate_limit', error_code: 'slow_down', message: 'do not log this token', details: { secret: 'private' },
    }, { status: 429, headers: { 'retry-after': '5', 'x-request-id': 'fixture-request' } }),
  });
  await assert.rejects(client.listPublicAgentReleases(), error => {
    assert.ok(error instanceof CloudPrintError);
    assert.deepEqual([error.kind, error.status, error.error, error.code, error.retryAfter, error.requestId],
      ['http', 429, 'rate_limit', 'slow_down', 5, 'fixture-request']);
    assert.doesNotMatch(JSON.stringify(error), /private|secret|do not log/);
    return true;
  });
});

test('surfaces redirect, network and malformed response failures', async () => {
  const redirect = new CloudPrintClient({ fetch: async () => Response.redirect('https://elsewhere.test/') });
  await assert.rejects(redirect.listPublicAgentReleases(), { kind: 'http', status: 302 });
  const network = new CloudPrintClient({ fetch: async () => { throw new Error('private data'); } });
  await assert.rejects(network.listPublicAgentReleases(), { kind: 'network' });
  const malformed = new CloudPrintClient({ fetch: async () => new Response('<html>') });
  await assert.rejects(malformed.listPublicAgentReleases(), { kind: 'response', status: 200 });
});

test('enforces deadlines and validates configuration before contacting the API', async () => {
  assert.throws(() => new CloudPrintClient({ baseUrl: 'http://example.test' }), TypeError);
  assert.throws(() => new CloudPrintClient({ baseUrl: 'https://name:password@example.test/' }), TypeError);
  const client = new CloudPrintClient({
    timeoutMs: 5,
    fetch: async (_url, { signal }) => {
      await delay(100, null, { signal });
      return Response.json({});
    },
  });
  await assert.rejects(client.listPublicAgentReleases(), { kind: 'timeout' });
  await assert.rejects(client.listPrinters(), { kind: 'configuration' });
  await assert.rejects(client.downloadPublicAgentInstaller({ filename: '..' }), TypeError);
  await assert.rejects(client.getPartnerUsage(), { kind: 'configuration' });
});
