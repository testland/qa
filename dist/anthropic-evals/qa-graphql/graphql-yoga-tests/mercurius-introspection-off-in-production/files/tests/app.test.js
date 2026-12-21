import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';

const app = buildApp({ env: 'test' });

test('order by id', async () => {
  const res = await app.inject({
    method: 'POST',
    url: '/graphql',
    payload: { query: '{ order(id: "o1") { id status } }' },
  });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body).data.order, { id: 'o1', status: 'open' });
});

test('orders filtered by status', async () => {
  const res = await app.inject({
    method: 'POST',
    url: '/graphql',
    payload: { query: '{ orders(status: "shipped") { id } }' },
  });
  assert.deepEqual(JSON.parse(res.body).data.orders, [{ id: 'o2' }]);
});
