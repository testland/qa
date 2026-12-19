'use strict';

function formatMoney({ amountMinor, currency }, locale) {
  const amount = amountMinor / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function cartTotal(lines) {
  const currency = lines[0].currency;
  const amountMinor = lines.reduce((sum, l) => sum + l.amountMinor * l.qty, 0);
  return { amountMinor, currency };
}

module.exports = { formatMoney, cartTotal };
