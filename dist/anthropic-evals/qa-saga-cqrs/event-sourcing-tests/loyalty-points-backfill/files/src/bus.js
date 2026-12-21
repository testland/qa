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
