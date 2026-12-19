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
