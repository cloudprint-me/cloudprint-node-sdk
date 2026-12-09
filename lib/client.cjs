'use strict';

const { CloudPrintOperations } = require('./generated.cjs');
const { applicationSigner, signAssertion } = require('./assertion.cjs');
const { CloudPrintError, makeUrl, normalizeBaseUrl, send, timeoutSignal, waitWithSignal } = require('./transport.cjs');

const PRODUCTION_API = 'https://public-api.cloudprint.me';
const MIRROR_API = 'https://public-api.cloudprint.by';

class CloudPrintClient extends CloudPrintOperations {
  #baseUrl;
  #assertionBaseUrl;
  #partnerAudience;
  #signer;
  #auth;
  #token;
  #issuingToken;
  #timeoutMs;
  #fetch;

  constructor(options = {}) {
    super((operation, request) => this.#request(operation, request));
    this.#baseUrl = normalizeBaseUrl(options.baseUrl ?? PRODUCTION_API);
    this.#assertionBaseUrl = normalizeBaseUrl(options.assertionBaseUrl ??
      (this.#baseUrl === MIRROR_API ? PRODUCTION_API : this.#baseUrl));
    this.#partnerAudience = options.partnerAudience ?? `${this.#assertionBaseUrl}/partner-api/v1`;
    this.#signer = applicationSigner(options.application);
    this.#auth = configureAuth(options.auth);
    this.#timeoutMs = options.timeoutMs ?? 30_000;
    this.#fetch = options.fetch ?? globalThis.fetch;
  }

  async #request(operation, options = {}) {
    const url = makeUrl(this.#baseUrl, operation.path, options);
    const timeout = timeoutSignal(options.timeoutMs ?? this.#timeoutMs);
    const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
    try {
      signal.throwIfAborted();
      if (operation.auth === 'developerApplicationAssertion') {
        const audience = operation.id === 'issueInstallationAccessToken'
          ? makeUrl(this.#assertionBaseUrl, operation.path, { installationId: options.installationId.toLowerCase() }).href
          : this.#partnerAudience;
        const bearer = await signAssertion(this.#signer, { audience, operationId: operation.id, signal });
        return await send(this.#fetch, url, operation, options, signal, bearer);
      }
      if (operation.auth === 'BearerAuth') {
        return await this.#requestWithAccessToken(url, operation, options, signal);
      }
      return await send(this.#fetch, url, operation, options, signal);
    } catch (error) {
      if (signal.aborted) {
        if (timeout.aborted && signal.reason === timeout.reason) {
          throw new CloudPrintError('timeout', 'The CloudPrint API request timed out.');
        }
        throw new CloudPrintError('cancelled', 'The CloudPrint API request was cancelled.');
      }
      throw error;
    }
  }

  async #requestWithAccessToken(url, operation, options, signal) {
    const token = await this.#accessToken(signal);
    try {
      return await send(this.#fetch, url, operation, options, signal, token.value);
    } catch (error) {
      if (!(error instanceof CloudPrintError) || error.status !== 401 || this.#auth.type === 'accessToken') {
        throw error;
      }
      if (this.#token === token) this.#token = undefined;
      if (operation.method !== 'GET') throw error;
    }

    const renewed = await this.#accessToken(signal);
    try {
      return await send(this.#fetch, url, operation, options, signal, renewed.value);
    } catch (error) {
      if (error instanceof CloudPrintError && error.status === 401 && this.#token === renewed) {
        this.#token = undefined;
      }
      throw error;
    }
  }

  #accessToken(signal) {
    signal.throwIfAborted();
    const auth = this.#auth;
    if (!auth) {
      throw new CloudPrintError('configuration', 'Configure Print API authentication to call this endpoint.');
    }
    if (auth.type === 'accessToken') return { value: auth.accessToken };
    if (this.#token && Date.now() < this.#token.refreshAt) return this.#token;

    // Sharing issuance avoids duplicate token requests. Each caller keeps its own deadline.
    this.#issuingToken ??= this.#issueToken(auth).finally(() => {
      this.#issuingToken = undefined;
    });
    return waitWithSignal(this.#issuingToken, signal);
  }

  async #issueToken(auth) {
    const started = Date.now();
    const issued = auth.type === 'clientCredentials'
      ? await this.issueOAuthToken({
          body: {
            grant_type: 'client_credentials',
            client_id: auth.clientId,
            client_secret: auth.clientSecret,
            scope: auth.scopes?.length ? auth.scopes.join(' ') : undefined,
          },
        })
      : await this.issueInstallationAccessToken({
          installationId: auth.installationId,
          body: auth.permissions ? { permissions: auth.permissions } : undefined,
        });
    if (!validBearer(issued?.access_token) || !Number.isSafeInteger(issued.expires_in) || issued.expires_in <= 0) {
      throw new CloudPrintError('response', 'The CloudPrint API returned an invalid access token response.');
    }
    const lifetime = issued.expires_in * 1000;
    this.#token = { value: issued.access_token, refreshAt: started + lifetime - Math.min(30_000, lifetime / 2) };
    return this.#token;
  }
}

function validBearer(value) {
  return typeof value === 'string' && /^[A-Za-z0-9._~+/-]+=*$/.test(value);
}

function configureAuth(auth) {
  if (!auth) return undefined;
  switch (auth.type) {
    case 'clientCredentials':
      if (!auth.clientId || !auth.clientSecret) {
        throw new TypeError('Provide the Account API clientId and clientSecret.');
      }
      return { ...auth, scopes: auth.scopes && [...auth.scopes] };
    case 'installation':
      if (!auth.installationId) throw new TypeError('Provide the App Installation installationId.');
      return { ...auth, permissions: auth.permissions && [...auth.permissions] };
    case 'accessToken':
      if (!validBearer(auth.accessToken)) throw new TypeError('Provide a valid CloudPrint accessToken.');
      return { ...auth };
    default:
      throw new TypeError('Choose clientCredentials, installation or accessToken authentication.');
  }
}

module.exports = { CloudPrintClient, PRODUCTION_API, MIRROR_API };
