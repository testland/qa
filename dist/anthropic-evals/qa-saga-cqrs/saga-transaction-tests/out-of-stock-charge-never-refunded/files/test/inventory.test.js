'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { InMemoryBus } = require('../src/bus');
const { InventoryService } = require('../src/inventory');

test('inventory reports a failed reservation when stock is short', async () => {
  const bus = new InMemoryBus();
  new InventoryService(bus, { KETTLE: 0 }).start();
  await bus.publish({ type: 'PaymentCaptured', orderId: 'o-1', items: [{ sku: 'KETTLE', qty: 1 }] });
  assert.equal(bus.published.at(-1).type, 'InventoryReservationFailed');
});
