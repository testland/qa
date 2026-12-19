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
