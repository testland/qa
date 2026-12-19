# Cover the new compensation retries in the checkout saga (OPS-311)

## Problem Description

OPS-311: last month a single 504 from the payment provider during a refund
left nine orders charged with no refund and their stock still held, because
the saga gave up on the first failed compensation. This PR wraps every
compensation in `withRetry` (3 attempts) so a transient error no longer
strands an order.

QA won't sign off until the compensation retries are covered by tests. There
is one retry test in `test/saga.test.js` already; please add whatever else is
needed so we can merge this with confidence. If the tests turn up problems,
fix them in this PR.

`docs/psp-refunds.md` is the provider's documentation for the refund call.

## Output Specification

- Add tests to `test/`. `npm test` must pass, and the three tests already in
  `test/saga.test.js` must still pass unchanged.
- Change anything under `src/` (and the fakes in `test/fakes.js`, if they
  need to model the provider more faithfully) as your answer requires.
- In your answer, say whether this PR is safe to merge and why.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "checkout-saga",
  "version": "2.9.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/retry.js ===============
'use strict';

async function withRetry(fn, { attempts = 3 } = {}) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
    }
  }
  throw last;
}

module.exports = { withRetry };

=============== FILE: src/inventory.js ===============
'use strict';

// Postgres-backed in production (one row per reservation); in-memory here.
class Inventory {
  constructor(stock) {
    this.available = { ...stock };
    this.reservations = new Map();
    this.nextId = 1;
  }

  reserve(sku, qty) {
    if ((this.available[sku] || 0) < qty) throw new Error(`out of stock: ${sku}`);
    this.available[sku] -= qty;
    const id = `res-${this.nextId++}`;
    this.reservations.set(id, { sku, qty });
    return id;
  }

  release(reservationId) {
    const r = this.reservations.get(reservationId);
    if (!r) throw new Error(`unknown reservation ${reservationId}`);
    this.available[r.sku] += r.qty;
  }
}

module.exports = { Inventory };

=============== FILE: src/payments.js ===============
'use strict';

class PaymentsClient {
  constructor(psp) {
    this.psp = psp;
  }

  async charge(customerId, amountCents) {
    const res = await this.psp.post('/charges', { customer: customerId, amount: amountCents });
    return res.id;
  }

  async refund(chargeId, amountCents) {
    await this.psp.post('/refunds', { charge: chargeId, amount: amountCents });
  }
}

module.exports = { PaymentsClient };

=============== FILE: src/saga.js ===============
'use strict';

const { withRetry } = require('./retry');

class CheckoutSaga {
  constructor({ inventory, payments, shipping }) {
    this.inventory = inventory;
    this.payments = payments;
    this.shipping = shipping;
  }

  async run(order) {
    const ctx = { sagaId: order.id };
    const steps = [
      { name: 'reserve',
        action: async () => { ctx.reservationId = await this.inventory.reserve(order.sku, order.qty); },
        compensate: () => this.inventory.release(ctx.reservationId) },
      { name: 'charge',
        action: async () => { ctx.chargeId = await this.payments.charge(order.customerId, order.amountCents); },
        compensate: () => this.payments.refund(ctx.chargeId, order.amountCents) },
      { name: 'ship',
        action: async () => { ctx.shipmentId = await this.shipping.create(order.id); } },
    ];
    const done = [];
    try {
      for (const step of steps) {
        await step.action();
        done.push(step);
      }
      return { status: 'COMPLETED', ctx };
    } catch (err) {
      for (const step of done.reverse()) {
        if (!step.compensate) continue;
        try {
          await withRetry(step.compensate, { attempts: 3 });
        } catch (compErr) {
          return { status: 'COMPENSATION_FAILED', step: step.name, error: compErr.message, ctx };
        }
      }
      return { status: 'COMPENSATED', error: err.message, ctx };
    }
  }
}

module.exports = { CheckoutSaga };

=============== FILE: test/fakes.js ===============
'use strict';

class FakePsp {
  constructor() {
    this.charges = [];
    this.refunds = [];
    this.failures = [];
  }

  // Queue an error for the next call to `path`; the call is rejected and nothing is recorded.
  failNext(path, status = 503) {
    this.failures.push({ path, status });
  }

  async post(path, body) {
    const i = this.failures.findIndex((f) => f.path === path);
    if (i >= 0) {
      const { status } = this.failures.splice(i, 1)[0];
      throw Object.assign(new Error(`PSP ${status}`), { status });
    }
    if (path === '/charges') {
      const id = `ch_${this.charges.length + 1}`;
      this.charges.push({ id, ...body });
      return { id };
    }
    if (path === '/refunds') {
      this.refunds.push({ ...body });
      return { id: `re_${this.refunds.length}` };
    }
    throw new Error(`unexpected path ${path}`);
  }
}

class FakeShipping {
  constructor({ fail = false } = {}) {
    this.fail = fail;
  }

  async create(orderId) {
    if (this.fail) throw new Error('carrier unavailable');
    return `sh-${orderId}`;
  }
}

module.exports = { FakePsp, FakeShipping };

=============== FILE: test/saga.test.js ===============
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

=============== FILE: docs/psp-refunds.md ===============
# Refunds (provider API reference, excerpt)

`POST /refunds` - body `{ "charge": "<charge id>", "amount": <minor units> }`

Optional header `Idempotency-Key`: if a request arrives with a key already used
in the last 24 hours, the original refund is returned and no new refund is
created.

Errors: `503` - the refund was not created. `504` - our edge timed out waiting
for the refund service; the refund may or may not have been created.
