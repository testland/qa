'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { replay, canApplyCoupon, totalCents } = require('../src/cart');

const prices = { A: 1000, B: 250 };

test('a replayed cart totals its lines', () => {
  const s = replay([
    { type: 'CartOpened', cartId: 'c1' },
    { type: 'ItemAdded', sku: 'A', qty: 2 },
    { type: 'ItemAdded', sku: 'B', qty: 4 },
    { type: 'ItemRemoved', sku: 'B' },
  ]);
  assert.equal(totalCents(s, prices), 2000);
});

test('a coupon is applied once', () => {
  const s = replay([
    { type: 'CartOpened', cartId: 'c1' },
    { type: 'ItemAdded', sku: 'A', qty: 1 },
    { type: 'CouponApplied', code: 'SPRING10', percentOff: 10 },
  ]);
  assert.equal(totalCents(s, prices), 900);
  assert.equal(canApplyCoupon(s, 'SPRING10'), false);
});
