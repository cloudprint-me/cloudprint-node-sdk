'use strict';

class CloudPrintError extends Error {
  constructor(kind, message, metadata = {}) {
    super(message);
    this.name = 'CloudPrintError';
    this.kind = kind;
    this.status = metadata.status;
    this.error = metadata.error;
    this.code = metadata.code;
    this.requestId = metadata.requestId;
    this.retryAfter = metadata.retryAfter;
  }
}

function safeIdentifier(value) {
  return typeof value === 'string' && /^[A-Za-z0-9._:-]{1,128}$/.test(value) ? value : undefined;
}

function retryAfterSeconds(value) {
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return Number(value);
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

function responseMetadata(response) {
  return {
    status: response.status,
    requestId: safeIdentifier(response.headers.get('x-request-id')),
    retryAfter: retryAfterSeconds(response.headers.get('retry-after')),
  };
}

function normalizeBaseUrl(value) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) ||
      url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new TypeError('The API base URL must be an HTTPS origin or an HTTP loopback origin.');
  }
  return url.origin;
}

function makeUrl(baseUrl, path, options) {
  const route = path.replace(/\{(\w+)\}/g, (_, field) => {
    const value = options[field];
    if (typeof value !== 'string' || value.length === 0 || value === '.' || value === '..') {
      throw new TypeError(`Provide a valid ${field} for this CloudPrint request.`);
    }
    return encodeURIComponent(value);
  });
  const url = new URL(route, baseUrl);
  for (const [name, value] of Object.entries(options.query ?? {})) {
    if (value !== null && value !== undefined) url.searchParams.set(name, String(value));
  }
  return url;
}

function makeBody(encoding, body, headers) {
  if (body === undefined || !encoding) return undefined;
  if (encoding === 'multipart/form-data') {
    const { file, filename, document_format, document_raw_language } = body;
    if (!(file instanceof Blob) && !(file instanceof Uint8Array)) {
      throw new TypeError('The uploaded file must be a Blob, Buffer or Uint8Array.');
    }
    const blob = file instanceof Blob ? file : new Blob([file], {
      type: document_format === 'raw' ? 'application/octet-stream' : 'application/pdf',
    });
    const form = new FormData();
    form.set('file', blob, filename ?? file.name ?? (document_format === 'raw' ? 'document.raw' : 'document.pdf'));
    if (document_format != null) form.set('document_format', document_format);
    if (document_raw_language != null) form.set('document_raw_language', document_raw_language);
    return form;
  }

  headers.set('content-type', encoding);
  if (encoding === 'application/x-www-form-urlencoded') {
    return new URLSearchParams(Object.entries(body).filter(([, value]) => value != null));
  }
  return JSON.stringify(body);
}

async function send(fetch, url, operation, options, signal, bearer) {
  const headers = new Headers();
  headers.set('accept', operation.result === 'binary' ? 'application/octet-stream' : 'application/json');
  if (bearer) headers.set('authorization', `Bearer ${bearer}`);
  if (options.requestId !== undefined) headers.set('x-request-id', options.requestId);
  if (options.idempotencyKey !== undefined) headers.set('idempotency-key', options.idempotencyKey);
  if (operation.idempotencyRequired && !headers.get('idempotency-key')) {
    throw new TypeError('Provide an idempotencyKey for this CloudPrint request.');
  }
  if (operation.bodyRequired && options.body == null) {
    throw new TypeError('Provide a body for this CloudPrint request.');
  }
  const body = makeBody(operation.encoding, options.body, headers);
  let response;
  try {
    signal.throwIfAborted();
    response = await fetch(url.href, { method: operation.method, headers, body, signal, redirect: 'manual' });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new CloudPrintError('network', 'Could not reach the CloudPrint API.');
  }

  if (operation.success.includes(response.status)) {
    if (operation.result === 'binary') return response;
    if (operation.result === 'empty') return undefined;
    try {
      return await response.json();
    } catch (error) {
      if (signal.aborted) throw error;
      throw new CloudPrintError('response', 'The CloudPrint API returned an unreadable JSON response.',
        responseMetadata(response));
    }
  }

  const data = await response.json().catch(error => {
    if (signal.aborted) throw error;
    return undefined;
  });
  const error = safeIdentifier(data?.error);
  throw new CloudPrintError(
    'http',
    `CloudPrint API request failed with HTTP ${response.status}.`,
    { ...responseMetadata(response), error, code: safeIdentifier(data?.error_code) ?? error },
  );
}

function timeoutSignal(timeoutMs) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_147_483_647) {
    throw new TypeError('timeoutMs must be an integer between 1 and 2147483647.');
  }
  return AbortSignal.timeout(timeoutMs);
}

async function waitWithSignal(value, signal) {
  let onAbort;
  const abort = new Promise((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    if (signal.aborted) onAbort();
  });
  try {
    return await Promise.race([abort, value]);
  } finally {
    signal.removeEventListener('abort', onAbort);
  }
}

module.exports = { CloudPrintError, makeUrl, normalizeBaseUrl, send, timeoutSignal, waitWithSignal };
