'use strict';

class FakePsp {
  constructor() {
    this.charges = [];
    this.refunds = [];
  }

  async charge(customerId, amountCents) {
    this.charges.push({ customerId, amountCents });
    return `ch-${this.charges.length}`;
  }

  async refund(chargeId, amountCents) {
    this.refunds.push({ chargeId, amountCents });
  }
}

module.exports = { FakePsp };
