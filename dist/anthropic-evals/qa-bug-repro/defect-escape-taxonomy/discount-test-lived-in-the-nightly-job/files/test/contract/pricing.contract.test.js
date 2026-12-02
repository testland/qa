'use strict';
// Pricing rules agreed with finance (FIN-PR-2025-04). Each case is a contract.
const test = require('node:test');
const assert = require('node:assert/strict');
const { orderTotal } = require('../../src/pricing');

test('order of 600 gets the 10% tier once', () => {
  assert.equal(orderTotal([{ price: 600, qty: 1 }]), 540);
});
test('order of 250 gets the 5% tier', () => {
  assert.equal(orderTotal([{ price: 125, qty: 2 }]), 237.5);
});
