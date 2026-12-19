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
