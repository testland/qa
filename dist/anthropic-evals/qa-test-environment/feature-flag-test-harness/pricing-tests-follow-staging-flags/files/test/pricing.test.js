'use strict';

const { before, test } = require('node:test');
const assert = require('node:assert/strict');
const { initFlags, flags } = require('../src/flags');
const { quote } = require('../src/pricing');

before(async () => {
  await initFlags(); // staging flag service, see .env.test
});

test('new pricing is enabled', async () => {
  assert.equal(await flags().getBooleanValue('new_pricing', false), true);
});

test('a 250 pound cart gets the 8% tier', async () => {
  const q = await quote({ lines: [{ unitPence: 12500, qty: 2 }] });
  assert.equal(q.discount, 2000);
});

test('a 30 pound cart gets no discount', async () => {
  const q = await quote({ lines: [{ unitPence: 1500, qty: 2 }] });
  assert.equal(q.discount, 0);
});
