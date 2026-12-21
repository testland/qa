'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { replay, totals } = require('../src/order');

const placed = { type: 'OrderPlaced', orderId: 'o-2001', customerId: 'c-9' };

test('an order with v2 lines totals per currency', () => {
  const state = replay([
    placed,
    { type: 'ItemAdded', schemaVersion: 2, orderId: 'o-2001', sku: 'SKU-7', quantity: 2, unitPrice: { amount: 1250, currency: 'EUR' } },
    { type: 'ItemAdded', schemaVersion: 2, orderId: 'o-2001', sku: 'SKU-9', quantity: 1, unitPrice: { amount: 900, currency: 'GBP' } },
  ]);
  assert.deepEqual(totals(state), { EUR: 2500, GBP: 900 });
});

test('confirming an order changes its status', () => {
  const state = replay([placed, { type: 'OrderConfirmed', orderId: 'o-2001' }]);
  assert.equal(state.status, 'confirmed');
  assert.equal(state.version, 2);
});
