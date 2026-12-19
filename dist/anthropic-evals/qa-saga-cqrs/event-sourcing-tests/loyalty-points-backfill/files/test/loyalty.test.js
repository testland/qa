'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { LoyaltyProjection } = require('../src/projections/loyalty');

const shipped = (id, customerId, amountCents, occurredAt) =>
  ({ id, type: 'OrderShipped', orderId: 'o-' + id, customerId, amountCents, occurredAt });

test('only shipped orders earn points', () => {
  const p = new LoyaltyProjection();
  p.handle({ ...shipped('e1', 'c-1', 4250, '2026-12-15T10:00:00Z'), type: 'OrderPlaced' });
  assert.equal(p.balance('c-1'), 0);
});

test('balances are kept per customer', () => {
  const p = new LoyaltyProjection();
  p.handle(shipped('e1', 'c-1', 4250, '2026-12-15T10:00:00Z'));
  p.handle(shipped('e2', 'c-2', 1000, '2026-12-15T11:00:00Z'));
  assert.ok(p.balance('c-1') > p.balance('c-2'));
  assert.equal(p.balance('c-3'), 0);
});
