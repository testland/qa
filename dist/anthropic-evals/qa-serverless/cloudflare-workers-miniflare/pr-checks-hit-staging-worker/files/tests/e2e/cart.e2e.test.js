import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.WORKER_URL;

test('catalog lookup returns price', async () => {
  const res = await fetch(`${BASE}/catalog/KB-104`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).price, 89);
});

test('cart add then remove', async () => {
  await fetch(`${BASE}/cart/qa-cart`, { method: 'POST', body: JSON.stringify({ sku: 'KB-104', qty: 2 }) });
  let items = await (await fetch(`${BASE}/cart/qa-cart`)).json();
  assert.deepEqual(items, { 'KB-104': 2 });
  await fetch(`${BASE}/cart/qa-cart`, { method: 'DELETE', body: JSON.stringify({ sku: 'KB-104' }) });
  items = await (await fetch(`${BASE}/cart/qa-cart`)).json();
  assert.deepEqual(items, {});
});
