'use strict';

// ItemAdded, schemaVersion 2 (since 2026-10-01):
//   { quantity, unitPrice: { amount, currency } }
function apply(state, e) {
  switch (e.type) {
    case 'OrderPlaced':
      return { id: e.orderId, customerId: e.customerId, status: 'open', lines: [], version: state.version + 1 };
    case 'ItemAdded':
      return {
        ...state,
        lines: [...state.lines, { sku: e.sku, quantity: e.quantity, unitPrice: e.unitPrice }],
        version: state.version + 1,
      };
    case 'OrderConfirmed':
      return { ...state, status: 'confirmed', version: state.version + 1 };
    default:
      throw new Error(`unknown event type ${e.type}`);
  }
}

function replay(events) {
  return events.reduce(apply, { version: 0, lines: [] });
}

function totals(state) {
  const byCurrency = {};
  for (const l of state.lines) {
    const c = l.unitPrice.currency;
    byCurrency[c] = (byCurrency[c] || 0) + l.quantity * l.unitPrice.amount;
  }
  return byCurrency;
}

module.exports = { apply, replay, totals };
