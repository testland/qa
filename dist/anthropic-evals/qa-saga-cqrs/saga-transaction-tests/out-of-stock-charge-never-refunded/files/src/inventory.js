'use strict';

class InventoryService {
  constructor(bus, stock) {
    this.bus = bus;
    this.stock = { ...stock };
  }

  start() {
    this.bus.subscribe('PaymentCaptured', (e) => this.onPaymentCaptured(e));
  }

  async onPaymentCaptured(e) {
    const short = e.items.find((i) => (this.stock[i.sku] || 0) < i.qty);
    if (short) {
      await this.bus.publish({ type: 'InventoryReservationFailed', orderId: e.orderId, sku: short.sku });
      return;
    }
    for (const i of e.items) this.stock[i.sku] -= i.qty;
    await this.bus.publish({ type: 'InventoryReserved', orderId: e.orderId });
  }
}

module.exports = { InventoryService };
