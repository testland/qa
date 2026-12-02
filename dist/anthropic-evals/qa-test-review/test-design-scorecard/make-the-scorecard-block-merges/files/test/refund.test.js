'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { refundAmount } = require('../src/refund');

test('refund', () => {
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 3, opened: false }), 80);
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 20, opened: false }), 64);
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 3, opened: true }), 68);
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 45, opened: false }), 0);
});

test('refundAmount rounds a late refund to whole cents', () => {
  const total = 19.99;
  const lateRate = 0.8;

  const refund = refundAmount({ total, daysSincePurchase: 20, opened: false });

  assert.equal(refund, Math.round(total * lateRate * 100) / 100);
});
