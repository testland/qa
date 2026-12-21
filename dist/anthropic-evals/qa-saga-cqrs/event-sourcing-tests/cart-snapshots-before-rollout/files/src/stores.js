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
