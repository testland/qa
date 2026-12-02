'use strict';

function applyCoupon(total, coupon, now = new Date()) {
  if (coupon.expiresAt !== null && coupon.expiresAt.getTime() < now.getTime()) {
    return { total, applied: false, reason: 'EXPIRED' };
  }
  const discount = Math.round(total * coupon.pct) / 100;
  return { total: Math.round((total - discount) * 100) / 100, applied: true, reason: null };
}

module.exports = { applyCoupon };
