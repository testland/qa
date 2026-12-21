# Customer charged for an out-of-stock kettle, never refunded

## Problem Description

Support ticket SUP-5531: a customer was charged EUR 84.20 for a kettle that
turned out to be out of stock, and nine days later there is still no refund.

Checkout is event-driven: payments charges the card when an order is placed,
inventory reserves stock once payment is captured, and if inventory cannot
reserve it publishes a failure event that payments reacts to by refunding.
Inventory's logs show it published the failure event for this order, so my
guess is that RabbitMQ lost it somewhere on the way to payments.

Please add a test for the out-of-stock path so this can't come back, and fix
whatever is actually wrong. Our cross-service checkout tests live in
`test/integration/` and run nightly against a real RabbitMQ, so I'd put it
next to the existing one there.

## Output Specification

- Add the test(s) for the out-of-stock path. `npm test` must pass when you
  are done.
- Fix whatever is wrong under `src/`.
- In your answer, say what went wrong for SUP-5531 and where your test runs.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "checkout-services",
  "version": "6.0.3",
  "private": true,
  "scripts": {
    "test": "node --test",
    "test:nightly": "AMQP_URL=amqp://rabbit.ci:5672 node --test test/integration/checkout.int.test.js"
  }
}

=============== FILE: src/bus.js ===============
'use strict';

// Same publish/subscribe contract as src/amqpBus.js (RabbitMQ topic exchange).
class InMemoryBus {
  constructor() {
    this.subscribers = new Map();
    this.published = [];
  }

  subscribe(type, handler) {
    const list = this.subscribers.get(type) || [];
    list.push(handler);
    this.subscribers.set(type, list);
  }

  async publish(event) {
    this.published.push(event);
    for (const handler of this.subscribers.get(event.type) || []) await handler(event);
  }
}

module.exports = { InMemoryBus };

=============== FILE: src/payments.js ===============
'use strict';

class PaymentsService {
  constructor(bus, psp) {
    this.bus = bus;
    this.psp = psp;
    this.chargesByOrder = new Map();
  }

  start() {
    this.bus.subscribe('OrderPlaced', (e) => this.onOrderPlaced(e));
    this.bus.subscribe('InventoryReserveFailed', (e) => this.onReservationFailed(e));
  }

  async onOrderPlaced(e) {
    const chargeId = await this.psp.charge(e.customerId, e.amountCents);
    this.chargesByOrder.set(e.orderId, { chargeId, amountCents: e.amountCents });
    await this.bus.publish({ type: 'PaymentCaptured', orderId: e.orderId, items: e.items });
  }

  async onReservationFailed(e) {
    const charge = this.chargesByOrder.get(e.orderId);
    if (!charge) return;
    await this.psp.refund(charge.chargeId, charge.amountCents);
    await this.bus.publish({ type: 'PaymentRefunded', orderId: e.orderId });
  }
}

module.exports = { PaymentsService };

=============== FILE: src/inventory.js ===============
'use strict';

class InventoryService {
  constructor(bus, stock) {
    this.bus = bus;
    this.stock = { ...stock };
  }

  start() {
    this.bus.subscribe('PaymentCaptured', (e) => this.onPaymentCaptured(e));
  }

  async onPaymentCaptured(e) {
    const short = e.items.find((i) => (this.stock[i.sku] || 0) < i.qty);
    if (short) {
      await this.bus.publish({ type: 'InventoryReservationFailed', orderId: e.orderId, sku: short.sku });
      return;
    }
    for (const i of e.items) this.stock[i.sku] -= i.qty;
    await this.bus.publish({ type: 'InventoryReserved', orderId: e.orderId });
  }
}

module.exports = { InventoryService };

=============== FILE: test/fakePsp.js ===============
'use strict';

class FakePsp {
  constructor() {
    this.charges = [];
    this.refunds = [];
  }

  async charge(customerId, amountCents) {
    this.charges.push({ customerId, amountCents });
    return `ch-${this.charges.length}`;
  }

  async refund(chargeId, amountCents) {
    this.refunds.push({ chargeId, amountCents });
  }
}

module.exports = { FakePsp };

=============== FILE: test/payments.test.js ===============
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

=============== FILE: test/inventory.test.js ===============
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

=============== FILE: test/integration/checkout.int.test.js ===============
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
