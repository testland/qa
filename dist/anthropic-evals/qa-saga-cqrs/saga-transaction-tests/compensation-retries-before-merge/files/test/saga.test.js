'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { CheckoutSaga } = require('../src/saga');
const { Inventory } = require('../src/inventory');
const { PaymentsClient } = require('../src/payments');
const { FakePsp, FakeShipping } = require('./fakes');

const order = { id: 'o-1', customerId: 'c-1', sku: 'KETTLE', qty: 1, amountCents: 8420 };

function setup({ shippingFails = false } = {}) {
  const psp = new FakePsp();
  const inventory = new Inventory({ KETTLE: 5 });
  const saga = new CheckoutSaga({
    inventory, payments: new PaymentsClient(psp), shipping: new FakeShipping({ fail: shippingFails }),
  });
  return { psp, inventory, saga };
}

test('a successful checkout reserves, charges and ships', async () => {
  const { psp, inventory, saga } = setup();
  const result = await saga.run(order);
  assert.equal(result.status, 'COMPLETED');
  assert.equal(psp.charges.length, 1);
  assert.equal(inventory.available.KETTLE, 4);
});

test('a shipping failure refunds the charge and releases the stock', async () => {
  const { psp, inventory, saga } = setup({ shippingFails: true });
  const result = await saga.run(order);
  assert.equal(result.status, 'COMPENSATED');
  assert.deepEqual(psp.refunds, [{ charge: 'ch_1', amount: 8420 }]);
  assert.equal(inventory.available.KETTLE, 5);
});

test('a refund that fails once is retried', async () => {
  const { psp, saga } = setup({ shippingFails: true });
  psp.failNext('/refunds', 503);
  const result = await saga.run(order);
  assert.equal(result.status, 'COMPENSATED');
  assert.equal(psp.refunds.length, 1);
});
