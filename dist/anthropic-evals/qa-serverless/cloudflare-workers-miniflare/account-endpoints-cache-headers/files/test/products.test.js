import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { fakeKV, request } from './helpers.js';

const products = [{ sku: 'KB-104', name: 'Keyboard', price: 89 }];

function env() {
  return { CATALOG: fakeKV({ products: JSON.stringify(products) }), SESSIONS: fakeKV(), ORDERS: fakeKV() };
}

test('lists products', async () => {
  const res = await worker.fetch(request('/api/products'), env());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), products);
});

test('unknown path is 404', async () => {
  const res = await worker.fetch(request('/api/nope'), env());
  assert.equal(res.status, 404);
});
