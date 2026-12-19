'use strict';

// 1 point per whole euro on shipped orders, double on Saturday/Sunday (UTC).
class LoyaltyProjection {
  constructor() {
    this.points = new Map();
  }

  handle(e) {
    if (e.type !== 'OrderShipped') return;
    const day = new Date().getUTCDay();
    const multiplier = day === 0 || day === 6 ? 2 : 1;
    const earned = Math.floor(e.amountCents / 100) * multiplier;
    this.points.set(e.customerId, this.balance(e.customerId) + earned);
  }

  balance(customerId) {
    return this.points.get(customerId) || 0;
  }
}

module.exports = { LoyaltyProjection };
