'use strict';

class FakeInventory {
  constructor(stock) { this.available = { ...stock }; this.held = new Map(); this.n = 0; }
  async reserve(sku, qty) {
    if ((this.available[sku] || 0) < qty) throw new Error(`out of stock: ${sku}`);
    this.available[sku] -= qty;
    const id = `res-${++this.n}`;
    this.held.set(id, { sku, qty });
    return id;
  }
  async release(id) {
    const r = this.held.get(id);
    this.held.delete(id);
    this.available[r.sku] += r.qty;
  }
}

class FakePayments {
  constructor() { this.charges = new Map(); this.refunds = []; this.n = 0; }
  async charge(card, amountCents) {
    if (card === 'DECLINE') throw new Error('card declined');
    const id = `ch-${++this.n}`;
    this.charges.set(id, amountCents);
    return id;
  }
  async refund(chargeId) {
    if (!this.charges.has(chargeId)) throw new Error(`no such charge ${chargeId}`);
    this.refunds.push(chargeId);
  }
}

// mode: 'ok' | 'reject' (nothing created) | 'timeoutAfterCreate' (label created, then error)
class FakeCarrier {
  constructor(mode = 'ok') { this.mode = mode; this.shipments = new Map(); this.cancelled = []; }
  async createShipment(orderId) {
    if (this.mode === 'reject') throw new Error('carrier rejected shipment');
    this.shipments.set(orderId, `sh-${orderId}`);
    if (this.mode === 'timeoutAfterCreate') throw new Error('carrier timeout');
    return `sh-${orderId}`;
  }
  async cancelForOrder(orderId) {
    if (!this.shipments.has(orderId)) throw new Error(`404 no shipment for ${orderId}`);
    this.cancelled.push(orderId);
  }
}

module.exports = { FakeInventory, FakePayments, FakeCarrier };
