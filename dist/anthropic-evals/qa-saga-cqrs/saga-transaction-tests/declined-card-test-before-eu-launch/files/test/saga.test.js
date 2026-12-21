'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { CheckoutSaga } = require('../src/saga');
const { FakeInventory, FakePayments, FakeCarrier } = require('./fakes');

const order = (overrides = {}) =>
  ({ id: 'o-77', sku: 'KETTLE', qty: 1, card: 'VISA-OK', amountCents: 8420, ...overrides });

function setup(carrierMode = 'ok') {
  const inventory = new FakeInventory({ KETTLE: 3 });
  const payments = new FakePayments();
  const carrier = new FakeCarrier(carrierMode);
  return { inventory, payments, carrier, saga: new CheckoutSaga({ inventory, payments, carrier }) };
}

test('a checkout reserves stock, charges the card and books a shipment', async () => {
  const { inventory, payments, carrier, saga } = setup();
  const result = await saga.run(order());
  assert.equal(result.status, 'COMPLETED');
  assert.equal(inventory.available.KETTLE, 2);
  assert.equal(payments.charges.size, 1);
  assert.ok(carrier.shipments.has('o-77'));
});

test('INC-2207: a label created before a carrier timeout is cancelled and the order undone', async () => {
  const { inventory, payments, carrier, saga } = setup('timeoutAfterCreate');
  const result = await saga.run(order());
  assert.equal(result.status, 'COMPENSATED');
  assert.deepEqual(carrier.cancelled, ['o-77']);
  assert.deepEqual(payments.refunds, ['ch-1']);
  assert.equal(inventory.available.KETTLE, 3);
});
