const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.API_URL ?? 'http://127.0.0.1:3000';

test('checkout accepts a valid cart', async () => {
  const res = await fetch(`${BASE}/checkout`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cartId: 'c-1', items: [{ sku: 'KB-104', qty: 1 }] }),
  });
  assert.equal(res.status, 200);
});
