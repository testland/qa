import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';

const repo = {
  customerById: async (id) => ({ id, name: 'Northwind Retail' }),
  ordersFor: async (customerId, first) =>
    Array.from({ length: first }, (_, i) => ({
      id: `o_${i}`, placedAt: '2026-10-01', total: 1200,
    })),
  linesFor: async (orderId, first) =>
    Array.from({ length: first }, (_, i) => ({ sku: `SKU-${i}`, qty: 1, price: 100 })),
};

test('customer orders come back with their lines', async () => {
  const server = buildServer();
  const res = await server.executeOperation(
    {
      query: `query { customer(id: "c_1") { name orders(first: 3) { id lines(first: 2) { sku } } } }`,
    },
    { contextValue: { repo } },
  );

  assert.equal(res.body.kind, 'single');
  assert.equal(res.body.singleResult.errors, undefined);
  assert.equal(res.body.singleResult.data.customer.orders.length, 3);
});
