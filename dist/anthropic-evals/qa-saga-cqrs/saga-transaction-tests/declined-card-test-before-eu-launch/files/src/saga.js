'use strict';

class CheckoutSaga {
  constructor({ inventory, payments, carrier }) {
    this.inventory = inventory;
    this.payments = payments;
    this.carrier = carrier;
  }

  steps(order, ctx) {
    return [
      { name: 'reserve',
        action: async () => { ctx.reservationId = await this.inventory.reserve(order.sku, order.qty); },
        compensate: () => this.inventory.release(ctx.reservationId) },
      { name: 'charge',
        action: async () => { ctx.chargeId = await this.payments.charge(order.card, order.amountCents); },
        compensate: () => this.payments.refund(ctx.chargeId) },
      // INC-2207: the carrier can create the label and then time out, so the
      // cancel is registered before the call and runs whenever this step fails.
      { name: 'ship', registerBeforeAction: true,
        action: async () => { ctx.shipmentId = await this.carrier.createShipment(order.id); },
        compensate: () => this.carrier.cancelForOrder(order.id) },
    ];
  }

  async run(order) {
    const ctx = {};
    const toUndo = [];
    try {
      for (const step of this.steps(order, ctx)) {
        if (step.registerBeforeAction) toUndo.push(step);
        await step.action();
        if (!step.registerBeforeAction) toUndo.push(step);
      }
      return { status: 'COMPLETED', ctx };
    } catch (err) {
      for (const step of toUndo.reverse()) await step.compensate();
      return { status: 'COMPENSATED', failedWith: err.message, ctx };
    }
  }
}

module.exports = { CheckoutSaga };
