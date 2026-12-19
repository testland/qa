# Push sends rejected with 403 since the token-cache change

## Problem Description

Since 2.14 ("cache VAPID tokens per push service", see `CHANGELOG.md`), one
push service rejects every send to its users with 403. Sends through the other
push service still go out, but nobody has checked whether that's luck.

The only test of `src/push/vapid.js` checks the header's rough shape. I want
tests that pin what this header has to satisfy for any push service, so a
"performance" change like 2.14 can't break delivery again. Then fix the module
(and its config, if that's part of the problem).

## Output Specification

- Extend `test/vapid.test.mjs` (`node --test`, `node:crypto` only, no new
  packages). The tests must not depend on the real clock.
- Fix `src/push/vapid.js`, and `config/push.json` if needed.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "harbor-push",
  "version": "2.14.1",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: CHANGELOG.md ===============
## 2.14.0
- Cache the VAPID token per push service for a day instead of signing one per
  request (signing was 30% of campaign CPU).
- Give tokens 10 extra minutes of validity so long campaign runs don't hit
  expiry halfway through.

=============== FILE: config/push.json ===============
{
  "subject": "push-team@example.com",
  "publicKeyFile": "secrets/vapid-public.txt",
  "privateKeyFile": "secrets/vapid-private.pem"
}

=============== FILE: src/push/vapid.js ===============
import { createPrivateKey, sign } from 'node:crypto';

const b64url = (input) => Buffer.from(input).toString('base64url');
const DAY_MS = 24 * 60 * 60 * 1000;
const tokens = new Map();

// Authorization header value for one request to a push service endpoint.
export function vapidAuthorization({ endpoint, subject, publicKey, privateKeyPem, now = Date.now }) {
  const audience = new URL(endpoint).host;
  const cached = tokens.get(audience);
  if (cached && cached.until > now()) return cached.header;

  const iat = Math.floor(now() / 1000);
  const claims = {
    aud: audience,
    exp: iat + 24 * 60 * 60 + 10 * 60, // a day, plus 10 minutes for long campaign runs
    sub: subject,
  };
  const unsigned =
    `${b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64url(JSON.stringify(claims))}`;
  const signature = sign('sha256', Buffer.from(unsigned), {
    key: createPrivateKey(privateKeyPem),
    dsaEncoding: 'ieee-p1363',
  });
  const header = `vapid t=${unsigned}.${b64url(signature)}, k=${publicKey}`;
  tokens.set(audience, { header, until: now() + DAY_MS });
  return header;
}

export function clearTokenCache() {
  tokens.clear();
}

=============== FILE: test/vapid.test.mjs ===============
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
