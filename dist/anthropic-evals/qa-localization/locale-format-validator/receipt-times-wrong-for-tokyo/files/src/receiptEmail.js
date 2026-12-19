'use strict';

const { formatOrderTime } = require('./orderTime');

function receiptLines(order, user) {
  return [
    `Order ${order.id}`,
    `Placed: ${formatOrderTime(order.placedAt, user.locale)}`,
    `Items: ${order.items.length}`,
  ];
}

module.exports = { receiptLines };
