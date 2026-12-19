'use strict';

// Same publish/subscribe contract as src/amqpBus.js (RabbitMQ topic exchange).
class InMemoryBus {
  constructor() {
    this.subscribers = new Map();
    this.published = [];
  }

  subscribe(type, handler) {
    const list = this.subscribers.get(type) || [];
    list.push(handler);
    this.subscribers.set(type, list);
  }

  async publish(event) {
    this.published.push(event);
    for (const handler of this.subscribers.get(event.type) || []) await handler(event);
  }
}

module.exports = { InMemoryBus };
