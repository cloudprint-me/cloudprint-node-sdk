'use strict';

const { createPrivateKey, randomUUID, sign } = require('node:crypto');
const { CloudPrintError, waitWithSignal } = require('./transport.cjs');

function applicationSigner(application) {
  if (!application) return undefined;
  if (typeof application.signAssertion === 'function') {
    return application.signAssertion.bind(application);
  }
  const { clientId, keyId, privateKey } = application;
  if (!clientId || !keyId || !privateKey) {
    throw new TypeError('Provide the Developer Application clientId, keyId and privateKey.');
  }

  let key;
  try {
    key = privateKey.type === 'private' ? privateKey : createPrivateKey(privateKey);
  } catch {
    throw new TypeError('The Developer Application privateKey could not be read.');
  }
  if (key.asymmetricKeyType !== 'rsa' || key.asymmetricKeyDetails.modulusLength < 2048) {
    throw new TypeError('The Developer Application privateKey must be an RSA key of at least 2048 bits.');
  }

  return ({ audience }) => {
    const now = Math.floor(Date.now() / 1000);
    const header = encode({ alg: 'RS256', kid: keyId });
    const payload = encode({
      iss: clientId, sub: clientId, aud: audience, iat: now, exp: now + 120, jti: randomUUID(),
    });
    const message = `${header}.${payload}`;
    const signature = sign('RSA-SHA256', Buffer.from(message), key);
    return `${message}.${signature.toString('base64url')}`;
  };
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

async function signAssertion(signer, context) {
  if (!signer) {
    throw new CloudPrintError('configuration', 'Configure a Developer Application to call this endpoint.');
  }
  try {
    context.signal.throwIfAborted();
    const assertion = await waitWithSignal(signer(context), context.signal);
    if (typeof assertion !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(assertion)) {
      throw new TypeError('The signer did not return a compact JWT.');
    }
    return assertion;
  } catch (error) {
    if (context.signal.aborted) throw error;
    throw new CloudPrintError('signing', 'Could not sign the Developer Application assertion.');
  }
}

module.exports = { applicationSigner, signAssertion };
