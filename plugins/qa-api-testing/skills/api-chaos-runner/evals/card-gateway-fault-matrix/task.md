# Build the nightly fault matrix for payments-api before the gateway migration

## Problem Description

SRE and the payments team agreed the dependency rules in `docs/resilience.md`
last quarter. The only evidence that any of them hold is the happy-path suite in
`tests/payments.api.test.js`, which runs against a perfect network.

We already run Toxiproxy in `docker-compose.chaos.yml`, with one proxy in front of
the card gateway simulator and one in front of fraud-score (see
`chaos/proxies.json`). The card gateway moves to a new provider in January and I
want a fault matrix we can run every night before and after the switch, so we know
whether the behaviour we promised is real.

I'll write the runner myself once the matrix exists. It will read the matrix, set
up each row's network condition through the Toxiproxy API, run the named test with
the row's expectation instead of the test's own assertions, then clean up.

## Output Specification

1. `chaos/matrix.json`: a JSON array of rows. Each row has an `id`, the `test` it
   runs (a test name from `tests/payments.api.test.js`, or a short description of
   a request sequence if no existing test fits), the network condition to apply
   (proxy name, Toxiproxy toxic type and attributes, or a proxy state), and
   `expect`: what the run must observe for that row to pass.
2. `chaos/MATRIX.md`: one or two sentences per row saying why the row exists and
   where its expectation comes from.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/resilience.md ===============
# payments-api: dependency resilience (agreed with SRE, October)

## card-gateway (proxy `card-gateway`)

- R1. Client timeout is 2000 ms per attempt. On timeout the API answers the
  caller `504 {"code":"GATEWAY_TIMEOUT"}`. No retry after a timeout: the charge
  may have gone through.
- R2. Connection reset before any response bytes: retry once with the same
  `Idempotency-Key`. If the retry fails too, answer `502 {"code":"GATEWAY_UNAVAILABLE"}`.
- R3. Circuit breaker: after 3 consecutive failed gateway calls the breaker opens
  for 30 s. While open, the API answers `503` with `Retry-After: 30` and does not
  call the gateway.

## fraud-score (proxy `fraud-score`)

- R4. Timeout 800 ms. If fraud-score is slow or unreachable the authorization
  still proceeds, and the response carries `"fraudCheck": "deferred"`. A
  background job rescores within 10 minutes.

## Not covered

Nothing has been agreed for throughput limits, slow connection close or
truncated responses on either dependency.

=============== FILE: chaos/proxies.json ===============
[
  { "name": "card-gateway", "listen": "0.0.0.0:9101", "upstream": "card-gateway-sim:8080", "enabled": true },
  { "name": "fraud-score", "listen": "0.0.0.0:9102", "upstream": "fraud-score:8080", "enabled": true }
]

=============== FILE: docker-compose.chaos.yml ===============
services:
  toxiproxy:
    image: ghcr.io/shopify/toxiproxy
    command: ["-host=0.0.0.0", "-config=/config/proxies.json"]
    volumes:
      - ./chaos/proxies.json:/config/proxies.json:ro
    ports:
      - "8474:8474"
  payments-api:
    build: .
    environment:
      CARD_GATEWAY_URL: http://toxiproxy:9101
      FRAUD_SCORE_URL: http://toxiproxy:9102
    ports:
      - "3000:3000"
  card-gateway-sim:
    build: ./sim/card-gateway
  fraud-score:
    build: ./sim/fraud-score

=============== FILE: tests/payments.api.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const BASE = process.env.PAYMENTS_URL ?? 'http://localhost:3000';

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json', 'idempotency-key': randomUUID() },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
}

test('authorize: approves a valid card', async () => {
  const r = await call('POST', '/payments', { amount: 4200, currency: 'EUR', card: 'tok_visa' });
  assert.equal(r.status, 201);
  assert.equal(r.body.status, 'authorized');
  assert.equal(r.body.fraudCheck, 'passed');
});

test('authorize: declines a card the gateway rejects', async () => {
  const r = await call('POST', '/payments', { amount: 4200, currency: 'EUR', card: 'tok_declined' });
  assert.equal(r.status, 402);
  assert.equal(r.body.code, 'CARD_DECLINED');
});

test('capture: captures an authorized payment', async () => {
  const auth = await call('POST', '/payments', { amount: 1500, currency: 'EUR', card: 'tok_visa' });
  const r = await call('POST', `/payments/${auth.body.id}/capture`);
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'captured');
});

test('refund: refunds a captured payment', async () => {
  const auth = await call('POST', '/payments', { amount: 900, currency: 'EUR', card: 'tok_visa' });
  await call('POST', `/payments/${auth.body.id}/capture`);
  const r = await call('POST', `/payments/${auth.body.id}/refunds`, { amount: 900 });
  assert.equal(r.status, 201);
});
