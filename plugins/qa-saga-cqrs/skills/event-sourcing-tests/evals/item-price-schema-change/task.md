# Invoices crash for every order placed before the multi-currency release

## Problem Description

On 1 October we shipped multi-currency. `ItemAdded` changed shape: it used to
carry `qty` and `priceCents` (everything was EUR back then), and since the
release it carries `quantity` and `unitPrice: { amount, currency }` with
`schemaVersion: 2`. `src/order.js` was updated to the new shape in the same
release.

Problem: anything that rebuilds an order from before 1 October now blows up.
Finance found it when the November invoice run died on the first old order
(`TypeError: Cannot read properties of undefined (reading 'currency')` in
`totals()`). A handful of orders are worse than old - o-1042 was opened on
30 September and had a second line added on 2 October, so its stream has one
line of each shape.

My plan was to bring the old events up to the new shape once and be done with
it. I started `scripts/migrate-events.js`, which reads the log, converts every
old `ItemAdded` and writes the file back. The production log is about 38
million lines, so I have booked the Sunday maintenance window for it. Once it
has run I want to stop carrying the old shape around in `src/order.js`.

Can you finish this off and add tests, so that the invoice run works for every
order we have ever taken?

## Output Specification

- Make `totals()` work for every order in `data/events.jsonl`, old, new and
  mixed. Change files under `src/` and `scripts/` as your answer requires.
- Add tests under `test/` for the change. `npm test` must pass, and the two
  tests already in `test/order.test.js` must still pass unchanged.
- In your answer, say exactly what should (and should not) happen in Sunday's
  maintenance window.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "orders-service",
  "version": "3.8.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/eventStore.js ===============
'use strict';

const fs = require('node:fs');

class ConcurrencyError extends Error {}

// One JSON event per line, in commit order. Events are never modified once
// written; append() is the only write path.
class EventStore {
  constructor(file) {
    this.file = file;
  }

  readAll() {
    if (!fs.existsSync(this.file)) return [];
    return fs.readFileSync(this.file, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  }

  readStream(streamId) {
    return this.readAll().filter((e) => e.streamId === streamId);
  }

  append(streamId, events, expectedVersion) {
    const current = this.readStream(streamId).length;
    if (current !== expectedVersion) {
      throw new ConcurrencyError(`${streamId}: expected v${expectedVersion}, at v${current}`);
    }
    const lines = events.map((e, i) => JSON.stringify({ ...e, streamId, seq: current + i + 1 }) + '\n');
    fs.appendFileSync(this.file, lines.join(''));
  }
}

module.exports = { EventStore, ConcurrencyError };

=============== FILE: src/order.js ===============
'use strict';

// ItemAdded, schemaVersion 2 (since 2026-10-01):
//   { quantity, unitPrice: { amount, currency } }
function apply(state, e) {
  switch (e.type) {
    case 'OrderPlaced':
      return { id: e.orderId, customerId: e.customerId, status: 'open', lines: [], version: state.version + 1 };
    case 'ItemAdded':
      return {
        ...state,
        lines: [...state.lines, { sku: e.sku, quantity: e.quantity, unitPrice: e.unitPrice }],
        version: state.version + 1,
      };
    case 'OrderConfirmed':
      return { ...state, status: 'confirmed', version: state.version + 1 };
    default:
      throw new Error(`unknown event type ${e.type}`);
  }
}

function replay(events) {
  return events.reduce(apply, { version: 0, lines: [] });
}

function totals(state) {
  const byCurrency = {};
  for (const l of state.lines) {
    const c = l.unitPrice.currency;
    byCurrency[c] = (byCurrency[c] || 0) + l.quantity * l.unitPrice.amount;
  }
  return byCurrency;
}

module.exports = { apply, replay, totals };

=============== FILE: scripts/migrate-events.js ===============
'use strict';

// One-off: bring every ItemAdded in the log up to schemaVersion 2 so that
// src/order.js only has to understand one shape. Sunday maintenance window.
// Usage: node scripts/migrate-events.js data/events.jsonl
const fs = require('node:fs');

const file = process.argv[2] || 'data/events.jsonl';
const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);

const out = lines.map((line) => {
  const e = JSON.parse(line);
  if (e.type === 'ItemAdded' && !e.schemaVersion) {
    // TODO: map qty / priceCents onto the v2 fields
  }
  return JSON.stringify(e);
});

fs.writeFileSync(file, out.join('\n') + '\n');

=============== FILE: test/order.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { replay, totals } = require('../src/order');

const placed = { type: 'OrderPlaced', orderId: 'o-2001', customerId: 'c-9' };

test('an order with v2 lines totals per currency', () => {
  const state = replay([
    placed,
    { type: 'ItemAdded', schemaVersion: 2, orderId: 'o-2001', sku: 'SKU-7', quantity: 2, unitPrice: { amount: 1250, currency: 'EUR' } },
    { type: 'ItemAdded', schemaVersion: 2, orderId: 'o-2001', sku: 'SKU-9', quantity: 1, unitPrice: { amount: 900, currency: 'GBP' } },
  ]);
  assert.deepEqual(totals(state), { EUR: 2500, GBP: 900 });
});

test('confirming an order changes its status', () => {
  const state = replay([placed, { type: 'OrderConfirmed', orderId: 'o-2001' }]);
  assert.equal(state.status, 'confirmed');
  assert.equal(state.version, 2);
});

=============== FILE: data/events.jsonl ===============
{"type":"OrderPlaced","orderId":"o-1007","customerId":"c-3","recordedAt":"2026-08-14T09:12:01Z","streamId":"o-1007","seq":1}
{"type":"ItemAdded","orderId":"o-1007","sku":"SKU-2","qty":3,"priceCents":499,"recordedAt":"2026-08-14T09:12:40Z","streamId":"o-1007","seq":2}
{"type":"ItemAdded","orderId":"o-1007","sku":"SKU-7","qty":1,"priceCents":1250,"recordedAt":"2026-08-14T09:13:02Z","streamId":"o-1007","seq":3}
{"type":"OrderConfirmed","orderId":"o-1007","recordedAt":"2026-08-14T09:15:30Z","streamId":"o-1007","seq":4}
{"type":"OrderPlaced","orderId":"o-1042","customerId":"c-11","recordedAt":"2026-09-30T21:40:11Z","streamId":"o-1042","seq":1}
{"type":"ItemAdded","orderId":"o-1042","sku":"SKU-4","qty":2,"priceCents":2000,"recordedAt":"2026-09-30T21:41:05Z","streamId":"o-1042","seq":2}
{"type":"ItemAdded","schemaVersion":2,"orderId":"o-1042","sku":"SKU-9","quantity":1,"unitPrice":{"amount":900,"currency":"GBP"},"recordedAt":"2026-10-02T08:03:44Z","streamId":"o-1042","seq":3}
{"type":"OrderConfirmed","orderId":"o-1042","recordedAt":"2026-10-02T08:05:10Z","streamId":"o-1042","seq":4}
{"type":"OrderPlaced","orderId":"o-2001","customerId":"c-9","recordedAt":"2026-11-03T14:20:00Z","streamId":"o-2001","seq":1}
{"type":"ItemAdded","schemaVersion":2,"orderId":"o-2001","sku":"SKU-7","quantity":2,"unitPrice":{"amount":1250,"currency":"EUR"},"recordedAt":"2026-11-03T14:20:31Z","streamId":"o-2001","seq":2}
{"type":"OrderConfirmed","orderId":"o-2001","recordedAt":"2026-11-03T14:22:09Z","streamId":"o-2001","seq":3}
