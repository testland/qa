'use strict';

class PaymentsService {
  constructor(bus, psp) {
    this.bus = bus;
    this.psp = psp;
    this.chargesByOrder = new Map();
  }

  start() {
    this.bus.subscribe('OrderPlaced', (e) => this.onOrderPlaced(e));
    this.bus.subscribe('InventoryReserveFailed', (e) => this.onReservationFailed(e));
  }

  async onOrderPlaced(e) {
    const chargeId = await this.psp.charge(e.customerId, e.amountCents);
    this.chargesByOrder.set(e.orderId, { chargeId, amountCents: e.amountCents });
    await this.bus.publish({ type: 'PaymentCaptured', orderId: e.orderId, items: e.items });
  }

  async onReservationFailed(e) {
    const charge = this.chargesByOrder.get(e.orderId);
    if (!charge) return;
    await this.psp.refund(charge.chargeId, charge.amountCents);
    await this.bus.publish({ type: 'PaymentRefunded', orderId: e.orderId });
  }
}

module.exports = { PaymentsService };
