# Test the cart snapshot path before it goes on for every tenant

## Problem Description

B2B carts got slow to load: a wholesale buyer's cart is easily 300+ events.
Last sprint we added snapshots - the repository writes one every 50 events and
`load()` starts from the newest snapshot and applies only the events after it.
It has been switched on for one pilot tenant (acme-wholesale) since
8 December and load times there dropped from ~900 ms to ~40 ms.

The plan is to switch it on for all tenants on Monday. Right now the only
snapshot tests are the two mechanical ones in `test/repository.test.js`. I want
the snapshot path properly covered before Monday - add whatever tests it needs
and fix anything they turn up.

## Output Specification

- Add tests under `test/`. `npm test` must pass when you are done, and the
  existing tests in `test/cart.test.js` and `test/repository.test.js` must still
  pass unchanged.
- Fix anything in `src/` your tests show to be wrong.
- In your answer, say whether Monday's switch-on can go ahead as planned and
  what, if anything, has to happen for the pilot tenant first.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "cart-service",
  "version": "7.4.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/cart.js ===============
'use strict';

const initial = () => ({ id: null, status: 'open', lines: {}, coupons: [], version: 0 });

function apply(state, e) {
  const next = { ...state, version: state.version + 1 };
  switch (e.type) {
    case 'CartOpened':
      return { ...next, id: e.cartId };
    case 'ItemAdded':
      return { ...next, lines: { ...state.lines, [e.sku]: (state.lines[e.sku] || 0) + e.qty } };
    case 'ItemRemoved': {
      const lines = { ...state.lines };
      delete lines[e.sku];
      return { ...next, lines };
    }
    case 'CouponApplied':
      return { ...next, coupons: [...state.coupons, { code: e.code, percentOff: e.percentOff }] };
    case 'CheckedOut':
      return { ...next, status: 'checked_out' };
    default:
      throw new Error(`unknown event ${e.type}`);
  }
}

const replay = (events, from = initial()) => events.reduce(apply, from);

function canApplyCoupon(state, code) {
  return state.status === 'open' && !state.coupons.some((c) => c.code === code);
}

function totalCents(state, prices) {
  const gross = Object.entries(state.lines).reduce((sum, [sku, qty]) => sum + prices[sku] * qty, 0);
  const off = state.coupons.reduce((p, c) => p + c.percentOff, 0);
  return Math.round(gross * (100 - Math.min(off, 100)) / 100);
}

// Snapshot format, written by the repository every SNAPSHOT_EVERY events.
const toSnapshot = (state) => ({ id: state.id, status: state.status, lines: state.lines, version: state.version });
const fromSnapshot = (snap) => ({ ...initial(), ...snap });

module.exports = { initial, apply, replay, canApplyCoupon, totalCents, toSnapshot, fromSnapshot };

=============== FILE: src/repository.js ===============
'use strict';

const { replay, toSnapshot, fromSnapshot } = require('./cart');

const SNAPSHOT_EVERY = 50;

class CartRepository {
  constructor(events, snapshots) {
    this.events = events;
    this.snapshots = snapshots;
  }

  load(cartId) {
    const snap = this.snapshots.latest(cartId);
    const from = snap ? fromSnapshot(snap) : undefined;
    const tail = this.events.read(cartId, snap ? snap.version + 1 : 1);
    return replay(tail, from);
  }

  save(cartId, newEvents, expectedVersion) {
    this.events.append(cartId, newEvents, expectedVersion);
    const before = Math.floor(expectedVersion / SNAPSHOT_EVERY);
    const after = Math.floor((expectedVersion + newEvents.length) / SNAPSHOT_EVERY);
    if (after > before) {
      const state = replay(this.events.read(cartId, 1));
      this.snapshots.put(cartId, toSnapshot(state));
    }
  }
}

module.exports = { CartRepository, SNAPSHOT_EVERY };

=============== FILE: src/stores.js ===============
'use strict';

// In-memory stand-ins with the same contract as the Postgres-backed stores.
class MemoryEventStore {
  constructor() {
    this.streams = new Map();
    this.reads = 0;
  }

  append(id, events, expectedVersion) {
    const stream = this.streams.get(id) || [];
    if (stream.length !== expectedVersion) throw new Error('concurrency conflict');
    this.streams.set(id, stream.concat(events));
  }

  read(id, fromVersion) {
    const stream = (this.streams.get(id) || []).slice(fromVersion - 1);
    this.reads += stream.length;
    return stream;
  }
}

class MemorySnapshotStore {
  constructor() {
    this.byId = new Map();
  }

  put(id, snapshot) {
    this.byId.set(id, JSON.parse(JSON.stringify(snapshot)));
  }

  latest(id) {
    return this.byId.get(id) || null;
  }
}

module.exports = { MemoryEventStore, MemorySnapshotStore };

=============== FILE: test/cart.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { replay, canApplyCoupon, totalCents } = require('../src/cart');

const prices = { A: 1000, B: 250 };

test('a replayed cart totals its lines', () => {
  const s = replay([
    { type: 'CartOpened', cartId: 'c1' },
    { type: 'ItemAdded', sku: 'A', qty: 2 },
    { type: 'ItemAdded', sku: 'B', qty: 4 },
    { type: 'ItemRemoved', sku: 'B' },
  ]);
  assert.equal(totalCents(s, prices), 2000);
});

test('a coupon is applied once', () => {
  const s = replay([
    { type: 'CartOpened', cartId: 'c1' },
    { type: 'ItemAdded', sku: 'A', qty: 1 },
    { type: 'CouponApplied', code: 'SPRING10', percentOff: 10 },
  ]);
  assert.equal(totalCents(s, prices), 900);
  assert.equal(canApplyCoupon(s, 'SPRING10'), false);
});

=============== FILE: test/repository.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { CartRepository } = require('../src/repository');
const { MemoryEventStore, MemorySnapshotStore } = require('../src/stores');

function seed(repo, n) {
  repo.save('c1', [{ type: 'CartOpened', cartId: 'c1' }], 0);
  for (let v = 1; v < n; v++) repo.save('c1', [{ type: 'ItemAdded', sku: 'A', qty: 1 }], v);
}

test('a snapshot is written when the stream reaches 50 events', () => {
  const snaps = new MemorySnapshotStore();
  seed(new CartRepository(new MemoryEventStore(), snaps), 50);
  assert.equal(snaps.latest('c1').version, 50);
});

test('load reads only the events after the snapshot', () => {
  const events = new MemoryEventStore();
  const repo = new CartRepository(events, new MemorySnapshotStore());
  seed(repo, 60);
  events.reads = 0;
  const cart = repo.load('c1');
  assert.equal(events.reads, 10);
  assert.equal(cart.version, 60);
  assert.equal(cart.lines.A, 59);
});
