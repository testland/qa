'use strict';

// Nightly only: needs a RabbitMQ broker (AMQP_URL). Skipped everywhere else.
const test = require('node:test');
const assert = require('node:assert/strict');

test('checkout happy path over RabbitMQ', { skip: !process.env.AMQP_URL && 'no AMQP_URL' }, async () => {
  const { AmqpBus } = require('../../src/amqpBus');
  const { PaymentsService } = require('../../src/payments');
  const { InventoryService } = require('../../src/inventory');
  const { FakePsp } = require('../fakePsp');
  const bus = await AmqpBus.connect(process.env.AMQP_URL);
  const psp = new FakePsp();
  new PaymentsService(bus, psp).start();
  new InventoryService(bus, { KETTLE: 5 }).start();
  await bus.publish({ type: 'OrderPlaced', orderId: 'o-9', customerId: 'c-9', amountCents: 8420,
    items: [{ sku: 'KETTLE', qty: 1 }] });
  await bus.waitFor('InventoryReserved', { orderId: 'o-9' }, 10000);
  assert.equal(psp.charges.length, 1);
  await bus.close();
});
