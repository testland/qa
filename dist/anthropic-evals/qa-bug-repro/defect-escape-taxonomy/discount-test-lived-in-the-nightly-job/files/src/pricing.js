'use strict';

const TIERS = [{ min: 500, pct: 10 }, { min: 200, pct: 5 }];

function tierDiscount(subtotal) {
  const tier = TIERS.find((t) => subtotal >= t.min);
  return tier ? Math.round(subtotal * tier.pct) / 100 : 0;
}

function orderTotal(lines, { promoPct = 0 } = {}) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const afterTier = subtotal - tierDiscount(subtotal);
  const promo = Math.round(afterTier * promoPct) / 100;
  return Math.round((afterTier - promo) * 100) / 100;
}

module.exports = { tierDiscount, orderTotal };
