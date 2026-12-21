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
