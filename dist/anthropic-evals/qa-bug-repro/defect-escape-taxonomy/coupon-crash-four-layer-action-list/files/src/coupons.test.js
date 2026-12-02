'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { applyCoupon } = require('./coupons');

const now = new Date('2026-11-01T12:00:00Z');

test('applies a coupon that has not expired', () => {
  const coupon = { pct: 10, expiresAt: new Date('2026-12-31T23:59:59Z') };
  assert.deepEqual(applyCoupon(80, coupon, now), { total: 72, applied: true, reason: null });
});

test('rejects an expired coupon', () => {
  const coupon = { pct: 10, expiresAt: new Date('2026-10-31T23:59:59Z') };
  assert.deepEqual(applyCoupon(80, coupon, now), { total: 80, applied: false, reason: 'EXPIRED' });
});
