'use strict';
const { EventEmitter } = require('node:events');

class EventLog extends EventEmitter {
  constructor() {
    super();
    this.events = [];
  }
  append(type, payload) {
    const evt = { id: this.events.length + 1, type, payload };
    this.events.push(evt);
    this.emit('event', evt);
    return evt;
  }
  since(id) {
    return this.events.filter((e) => e.id > id);
  }
}

module.exports = { EventLog };
