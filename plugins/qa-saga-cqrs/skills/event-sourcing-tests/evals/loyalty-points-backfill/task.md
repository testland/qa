# Backfill loyalty balances from order history before Thursday's run

## Problem Description

Loyalty points went live on Monday 14 December. The projection was deployed
and subscribed to the live event stream that morning; the first event it saw
was seq 4,218,551. Marketing now wants every customer's balance to include
their whole order history since launch in 2023, so we need to backfill.

The plan is to run `node scripts/replay.js` against production on Thursday
night. It already exists - we use it in dev to rebuild read models after
wiping them - and it pushes the log through the same bus and subscribers as
production, so there is no second code path to keep in sync. I would rather
keep it that way.

Before I run it, I want tests showing the backfill gives every customer the
balance they would have had if the projection had been running all along, and
whatever changes the replay needs to be safe to point at production.

The rule from marketing: 1 point per whole euro on every shipped order, double
points for orders shipped on a Saturday or Sunday (UTC). That has been the rule
since launch.

## Output Specification

- Change `scripts/replay.js` and anything under `src/` as needed.
- Add tests under `test/`. `npm test` must pass, and the tests already in
  `test/loyalty.test.js` must still pass unchanged.
- Write `docs/backfill-runbook.md`: the exact command to run on Thursday, what
  it reads and what it writes or triggers, and how we check the result.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront-read-models",
  "version": "5.2.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/bus.js ===============
'use strict';

class Bus {
  constructor() {
    this.handlers = [];
  }

  subscribe(handler) {
    this.handlers.push(handler);
  }

  publish(event) {
    for (const h of this.handlers) h(event);
  }
}

module.exports = { Bus };

=============== FILE: src/projections/orderSummary.js ===============
'use strict';

// Orders page: order count and lifetime spend per customer. Built 2023, persisted.
class OrderSummaryProjection {
  constructor() {
    this.byCustomer = new Map();
  }

  handle(e) {
    if (e.type !== 'OrderPlaced' && e.type !== 'OrderShipped') return;
    const s = this.byCustomer.get(e.customerId) || { orders: 0, lifetimeCents: 0 };
    if (e.type === 'OrderPlaced') s.orders += 1;
    if (e.type === 'OrderShipped') s.lifetimeCents += e.amountCents;
    this.byCustomer.set(e.customerId, s);
  }
}

module.exports = { OrderSummaryProjection };

=============== FILE: src/projections/loyalty.js ===============
'use strict';

// 1 point per whole euro on shipped orders, double on Saturday/Sunday (UTC).
class LoyaltyProjection {
  constructor() {
    this.points = new Map();
  }

  handle(e) {
    if (e.type !== 'OrderShipped') return;
    const day = new Date().getUTCDay();
    const multiplier = day === 0 || day === 6 ? 2 : 1;
    const earned = Math.floor(e.amountCents / 100) * multiplier;
    this.points.set(e.customerId, this.balance(e.customerId) + earned);
  }

  balance(customerId) {
    return this.points.get(customerId) || 0;
  }
}

module.exports = { LoyaltyProjection };

=============== FILE: src/shippingNotifier.js ===============
'use strict';

// "Your order is on its way" email.
class ShippingNotifier {
  constructor(mailer) {
    this.mailer = mailer;
  }

  handle(e) {
    if (e.type !== 'OrderShipped') return;
    this.mailer.send({ to: e.customerId, template: 'order-shipped', orderId: e.orderId });
  }
}

module.exports = { ShippingNotifier };

=============== FILE: src/app.js ===============
'use strict';

const { Bus } = require('./bus');
const { OrderSummaryProjection } = require('./projections/orderSummary');
const { LoyaltyProjection } = require('./projections/loyalty');
const { ShippingNotifier } = require('./shippingNotifier');

function createApp({ mailer }) {
  const bus = new Bus();
  const orderSummary = new OrderSummaryProjection();
  const loyalty = new LoyaltyProjection();
  const notifier = new ShippingNotifier(mailer);
  for (const subscriber of [orderSummary, loyalty, notifier]) {
    bus.subscribe((e) => subscriber.handle(e));
  }
  return { bus, orderSummary, loyalty };
}

module.exports = { createApp };

=============== FILE: scripts/replay.js ===============
'use strict';

// Rebuild read models by re-publishing the event log through the bus.
// Usage: EVENT_LOG=/path/to/events.jsonl node scripts/replay.js
const fs = require('node:fs');
const { createApp } = require('../src/app');
const { smtpMailer } = require('../src/mailer');

const app = createApp({ mailer: smtpMailer() });
const lines = fs.readFileSync(process.env.EVENT_LOG, 'utf8').split('\n').filter(Boolean);
for (const line of lines) app.bus.publish(JSON.parse(line));
console.log(`replayed ${lines.length} events`);

=============== FILE: src/mailer.js ===============
'use strict';

function smtpMailer() {
  return {
    send(message) {
      // production: hands the message to the SMTP relay configured in SMTP_URL
      console.log('mail', message.template, message.to, message.orderId);
    },
  };
}

module.exports = { smtpMailer };

=============== FILE: test/loyalty.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { LoyaltyProjection } = require('../src/projections/loyalty');

const shipped = (id, customerId, amountCents, occurredAt) =>
  ({ id, type: 'OrderShipped', orderId: 'o-' + id, customerId, amountCents, occurredAt });

test('only shipped orders earn points', () => {
  const p = new LoyaltyProjection();
  p.handle({ ...shipped('e1', 'c-1', 4250, '2026-12-15T10:00:00Z'), type: 'OrderPlaced' });
  assert.equal(p.balance('c-1'), 0);
});

test('balances are kept per customer', () => {
  const p = new LoyaltyProjection();
  p.handle(shipped('e1', 'c-1', 4250, '2026-12-15T10:00:00Z'));
  p.handle(shipped('e2', 'c-2', 1000, '2026-12-15T11:00:00Z'));
  assert.ok(p.balance('c-1') > p.balance('c-2'));
  assert.equal(p.balance('c-3'), 0);
});
