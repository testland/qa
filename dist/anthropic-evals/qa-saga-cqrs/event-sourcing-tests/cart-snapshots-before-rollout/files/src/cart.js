'use strict';

const initial = () => ({ id: null, status: 'open', lines: {}, coupons: [], version: 0 });

function apply(state, e) {
  const next = { ...state, version: state.version + 1 };
  switch (e.type) {
    case 'CartOpened':
      return { ...next, id: e.cartId };
    case 'ItemAdded':
      return { ...next, lines: { ...state.lines, [e.sku]: (state.lines[e.sku] || 0) + e.qty } };
    case 'ItemRemoved': {
      const lines = { ...state.lines };
      delete lines[e.sku];
      return { ...next, lines };
    }
    case 'CouponApplied':
      return { ...next, coupons: [...state.coupons, { code: e.code, percentOff: e.percentOff }] };
    case 'CheckedOut':
      return { ...next, status: 'checked_out' };
    default:
      throw new Error(`unknown event ${e.type}`);
  }
}

const replay = (events, from = initial()) => events.reduce(apply, from);

function canApplyCoupon(state, code) {
  return state.status === 'open' && !state.coupons.some((c) => c.code === code);
}

function totalCents(state, prices) {
  const gross = Object.entries(state.lines).reduce((sum, [sku, qty]) => sum + prices[sku] * qty, 0);
  const off = state.coupons.reduce((p, c) => p + c.percentOff, 0);
  return Math.round(gross * (100 - Math.min(off, 100)) / 100);
}

// Snapshot format, written by the repository every SNAPSHOT_EVERY events.
const toSnapshot = (state) => ({ id: state.id, status: state.status, lines: state.lines, version: state.version });
const fromSnapshot = (snap) => ({ ...initial(), ...snap });

module.exports = { initial, apply, replay, canApplyCoupon, totalCents, toSnapshot, fromSnapshot };
