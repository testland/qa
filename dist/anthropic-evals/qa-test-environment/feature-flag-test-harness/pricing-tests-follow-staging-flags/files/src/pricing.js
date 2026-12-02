'use strict';

const { flags } = require('./flags');

function tieredDiscount(subtotal) {
  if (subtotal >= 50000) return Math.round(subtotal * 0.12);
  if (subtotal >= 20000) return Math.round(subtotal * 0.08);
  if (subtotal >= 5000) return Math.round(subtotal * 0.03);
  return 0;
}

function flatDiscount(subtotal) {
  return subtotal >= 10000 ? Math.round(subtotal * 0.05) : 0;
}

async function quote(cart) {
  const subtotal = cart.lines.reduce((sum, l) => sum + l.unitPence * l.qty, 0);
  const tiered = await flags().getBooleanValue('new_pricing', false);
  const discount = tiered ? tieredDiscount(subtotal) : flatDiscount(subtotal);
  return { subtotal, discount, total: subtotal - discount, model: tiered ? 'tiered' : 'flat' };
}

module.exports = { quote };
