'use strict';

const { withRetry } = require('./retry');

class CheckoutSaga {
  constructor({ inventory, payments, shipping }) {
    this.inventory = inventory;
    this.payments = payments;
    this.shipping = shipping;
  }

  async run(order) {
    const ctx = { sagaId: order.id };
    const steps = [
      { name: 'reserve',
        action: async () => { ctx.reservationId = await this.inventory.reserve(order.sku, order.qty); },
        compensate: () => this.inventory.release(ctx.reservationId) },
      { name: 'charge',
        action: async () => { ctx.chargeId = await this.payments.charge(order.customerId, order.amountCents); },
        compensate: () => this.payments.refund(ctx.chargeId, order.amountCents) },
      { name: 'ship',
        action: async () => { ctx.shipmentId = await this.shipping.create(order.id); } },
    ];
    const done = [];
    try {
      for (const step of steps) {
        await step.action();
        done.push(step);
      }
      return { status: 'COMPLETED', ctx };
    } catch (err) {
      for (const step of done.reverse()) {
        if (!step.compensate) continue;
        try {
          await withRetry(step.compensate, { attempts: 3 });
        } catch (compErr) {
          return { status: 'COMPENSATION_FAILED', step: step.name, error: compErr.message, ctx };
        }
      }
      return { status: 'COMPENSATED', error: err.message, ctx };
    }
  }
}

module.exports = { CheckoutSaga };
