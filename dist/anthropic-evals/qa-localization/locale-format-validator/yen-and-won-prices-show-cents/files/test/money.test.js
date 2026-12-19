'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { formatMoney, cartTotal } = require('../src/money');

test('US dollars', () => {
  assert.equal(formatMoney({ amountMinor: 129999, currency: 'USD' }, 'en-US'), '$1,299.99');
});

test('pounds', () => {
  assert.equal(formatMoney({ amountMinor: 4500, currency: 'GBP' }, 'en-GB'), '£45.00');
});

test('cart total sums minor units', () => {
  const total = cartTotal([
    { amountMinor: 1999, currency: 'USD', qty: 2 },
    { amountMinor: 500, currency: 'USD', qty: 1 },
  ]);
  assert.equal(formatMoney(total, 'en-US'), '$44.98');
});
