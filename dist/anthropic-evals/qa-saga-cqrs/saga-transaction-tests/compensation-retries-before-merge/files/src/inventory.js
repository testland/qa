'use strict';

// Postgres-backed in production (one row per reservation); in-memory here.
class Inventory {
  constructor(stock) {
    this.available = { ...stock };
    this.reservations = new Map();
    this.nextId = 1;
  }

  reserve(sku, qty) {
    if ((this.available[sku] || 0) < qty) throw new Error(`out of stock: ${sku}`);
    this.available[sku] -= qty;
    const id = `res-${this.nextId++}`;
    this.reservations.set(id, { sku, qty });
    return id;
  }

  release(reservationId) {
    const r = this.reservations.get(reservationId);
    if (!r) throw new Error(`unknown reservation ${reservationId}`);
    this.available[r.sku] += r.qty;
  }
}

module.exports = { Inventory };
