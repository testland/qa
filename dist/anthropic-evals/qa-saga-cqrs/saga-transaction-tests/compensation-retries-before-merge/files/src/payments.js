'use strict';

class PaymentsClient {
  constructor(psp) {
    this.psp = psp;
  }

  async charge(customerId, amountCents) {
    const res = await this.psp.post('/charges', { customer: customerId, amount: amountCents });
    return res.id;
  }

  async refund(chargeId, amountCents) {
    await this.psp.post('/refunds', { charge: chargeId, amount: amountCents });
  }
}

module.exports = { PaymentsClient };
