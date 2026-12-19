'use strict';

// Separators and symbol placement per storefront locale.
const LOCALES = {
  'en-US': { group: ',', decimal: '.', symbolFirst: true },
  'en-GB': { group: ',', decimal: '.', symbolFirst: true },
  'de-DE': { group: '.', decimal: ',', symbolFirst: false },
};

const SYMBOLS = { USD: '$', GBP: '£', EUR: '€' };

function formatPrice(amount, currency, locale) {
  const cfg = LOCALES[locale] || LOCALES['en-US'];
  const [whole, fraction] = Math.abs(amount).toFixed(2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, cfg.group);
  const number = grouped + cfg.decimal + fraction;
  const symbol = SYMBOLS[currency] || currency;
  const text = cfg.symbolFirst ? symbol + number : number + ' ' + symbol;
  return amount < 0 ? '-' + text : text;
}

module.exports = { formatPrice };
