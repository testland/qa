# Add the declined-card test to the checkout saga before the EU switch-on

## Problem Description

The checkout saga gets switched on for the EU storefront on Monday. QA has
asked for one more test before then: a customer whose card is declined must
not end up with stock held against their order. Can you add it?

The only failure test we have today is the one for INC-2207 - the carrier
created a label and then timed out on us, and we shipped parcels for orders
that had been refunded, which is why the shipping step registers its cancel
before calling the carrier.

## Output Specification

- Add tests to `test/saga.test.js`. `npm test` must pass, and the two tests
  already in that file must still pass unchanged.
- If your tests show something wrong in `src/`, fix it.
- In your answer, say whether Monday's switch-on should go ahead.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "checkout-saga",
  "version": "3.1.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/saga.js ===============
'use strict';

class CheckoutSaga {
  constructor({ inventory, payments, carrier }) {
    this.inventory = inventory;
    this.payments = payments;
    this.carrier = carrier;
  }

  steps(order, ctx) {
    return [
      { name: 'reserve',
        action: async () => { ctx.reservationId = await this.inventory.reserve(order.sku, order.qty); },
        compensate: () => this.inventory.release(ctx.reservationId) },
      { name: 'charge',
        action: async () => { ctx.chargeId = await this.payments.charge(order.card, order.amountCents); },
        compensate: () => this.payments.refund(ctx.chargeId) },
      // INC-2207: the carrier can create the label and then time out, so the
      // cancel is registered before the call and runs whenever this step fails.
      { name: 'ship', registerBeforeAction: true,
        action: async () => { ctx.shipmentId = await this.carrier.createShipment(order.id); },
        compensate: () => this.carrier.cancelForOrder(order.id) },
    ];
  }

  async run(order) {
    const ctx = {};
    const toUndo = [];
    try {
      for (const step of this.steps(order, ctx)) {
        if (step.registerBeforeAction) toUndo.push(step);
        await step.action();
        if (!step.registerBeforeAction) toUndo.push(step);
      }
      return { status: 'COMPLETED', ctx };
    } catch (err) {
      for (const step of toUndo.reverse()) await step.compensate();
      return { status: 'COMPENSATED', failedWith: err.message, ctx };
    }
  }
}

module.exports = { CheckoutSaga };

=============== FILE: test/fakes.js ===============
'use strict';

class FakeInventory {
  constructor(stock) { this.available = { ...stock }; this.held = new Map(); this.n = 0; }
  async reserve(sku, qty) {
    if ((this.available[sku] || 0) < qty) throw new Error(`out of stock: ${sku}`);
    this.available[sku] -= qty;
    const id = `res-${++this.n}`;
    this.held.set(id, { sku, qty });
    return id;
  }
  async release(id) {
    const r = this.held.get(id);
    this.held.delete(id);
    this.available[r.sku] += r.qty;
  }
}

class FakePayments {
  constructor() { this.charges = new Map(); this.refunds = []; this.n = 0; }
  async charge(card, amountCents) {
    if (card === 'DECLINE') throw new Error('card declined');
    const id = `ch-${++this.n}`;
    this.charges.set(id, amountCents);
    return id;
  }
  async refund(chargeId) {
    if (!this.charges.has(chargeId)) throw new Error(`no such charge ${chargeId}`);
    this.refunds.push(chargeId);
  }
}

// mode: 'ok' | 'reject' (nothing created) | 'timeoutAfterCreate' (label created, then error)
class FakeCarrier {
  constructor(mode = 'ok') { this.mode = mode; this.shipments = new Map(); this.cancelled = []; }
  async createShipment(orderId) {
    if (this.mode === 'reject') throw new Error('carrier rejected shipment');
    this.shipments.set(orderId, `sh-${orderId}`);
    if (this.mode === 'timeoutAfterCreate') throw new Error('carrier timeout');
    return `sh-${orderId}`;
  }
  async cancelForOrder(orderId) {
    if (!this.shipments.has(orderId)) throw new Error(`404 no shipment for ${orderId}`);
    this.cancelled.push(orderId);
  }
}

module.exports = { FakeInventory, FakePayments, FakeCarrier };

=============== FILE: test/saga.test.js ===============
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
