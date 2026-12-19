'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const toxi = require('./toxi');
const { placeOrder } = require('./client');

before(() => toxi.addToxic('inventory', { name: 'slow', type: 'latency', attributes: { latency: 5000 } }));
after(() => toxi.reset());

test('order is placed when inventory is slow', async () => {
  const res = await placeOrder({ sku: 'SKU-1', qty: 1 });
  assert.equal(res.status, 201);
});
