'use strict';

function refundAmount({ total, daysSincePurchase, opened }) {
  if (daysSincePurchase > 30) return 0;
  let rate = daysSincePurchase > 14 ? 0.8 : 1;
  if (opened) rate -= 0.15;
  return Math.round(total * rate * 100) / 100;
}

module.exports = { refundAmount };
