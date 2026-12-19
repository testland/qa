'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { formatPrice } = require('../src/price');

test('US dollars', () => {
  assert.equal(formatPrice(1234.5, 'USD', 'en-US'), '$1,234.50');
  assert.equal(formatPrice(1250000, 'USD', 'en-US'), '$1,250,000.00');
});

test('UK pounds', () => {
  assert.equal(formatPrice(89.99, 'GBP', 'en-GB'), '£89.99');
});

test('German euros', () => {
  assert.equal(formatPrice(1234.5, 'EUR', 'de-DE'), '1.234,50 €');
});

test('refunds are negative', () => {
  assert.equal(formatPrice(-20, 'USD', 'en-US'), '-$20.00');
});
