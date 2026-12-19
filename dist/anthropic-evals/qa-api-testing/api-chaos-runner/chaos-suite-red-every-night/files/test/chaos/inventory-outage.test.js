'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const toxi = require('./toxi');
const { placeOrder } = require('./client');

before(() => toxi.setEnabled('inventory', false));
after(() => toxi.reset());

test('order is placed when inventory is down', async () => {
  const res = await placeOrder({ sku: 'SKU-1', qty: 1 });
  assert.equal(res.status, 201);
});
