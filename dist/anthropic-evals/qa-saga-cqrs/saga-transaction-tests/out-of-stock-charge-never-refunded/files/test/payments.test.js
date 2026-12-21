'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { InMemoryBus } = require('../src/bus');
const { PaymentsService } = require('../src/payments');
const { FakePsp } = require('./fakePsp');

test('payments charges on OrderPlaced and refunds when reservation fails', async () => {
  const bus = new InMemoryBus();
  const psp = new FakePsp();
  new PaymentsService(bus, psp).start();
  await bus.publish({ type: 'OrderPlaced', orderId: 'o-1', customerId: 'c-1', amountCents: 8420, items: [] });
  await bus.publish({ type: 'InventoryReserveFailed', orderId: 'o-1' });
  assert.deepEqual(psp.refunds, [{ chargeId: 'ch-1', amountCents: 8420 }]);
});
