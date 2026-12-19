'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { formatOrderTime } = require('../src/orderTime');

test('formats an order time for a US reader', () => {
  assert.equal(formatOrderTime('2026-05-04T05:30:00Z', 'en-US'), 'May 4, 2026, 5:30 AM');
});

test('formats an order time for a Japanese reader', () => {
  assert.equal(formatOrderTime('2026-05-04T05:30:00Z', 'ja-JP'), '2026/05/04 5:30');
});
