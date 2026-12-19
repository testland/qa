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
