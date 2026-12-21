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
