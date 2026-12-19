import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { vapidAuthorization, clearTokenCache } from '../src/push/vapid.js';

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
// Uncompressed P-256 point: the last 65 bytes of the SPKI encoding.
const rawPublicKey = publicKey.export({ type: 'spki', format: 'der' }).subarray(-65).toString('base64url');

test('builds a vapid Authorization header', () => {
  clearTokenCache();
  const header = vapidAuthorization({
    endpoint: 'https://updates.push.services.mozilla.com/wpush/v2/gAAAAABkZ3x',
    subject: 'push-team@example.com',
    publicKey: rawPublicKey,
    privateKeyPem,
  });
  assert.match(header, /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/);
});
