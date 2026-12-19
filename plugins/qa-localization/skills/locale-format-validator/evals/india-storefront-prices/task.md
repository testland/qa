# Add the India storefront to the price formatter

## Problem Description

We open the India storefront next month. It runs in two UI languages, English
(India) and Hindi, and prices are in rupees. Every price on the site, in emails
and on invoices goes through `formatPrice()` in `src/price.js`, so that is the
only place that needs to learn about India.

The catalogue team sent sample prices from the Mumbai catalogue in
`docs/india-catalogue-sample.md`. Finance will be reading the enterprise invoice
totals closely, so those amounts have to look right to an Indian reader.

## Output Specification

- Make `formatPrice()` handle INR for the `en-IN` and `hi-IN` locales.
- Extend `test/price.test.js` with cases for India, using the amounts from the
  sample. Keep the existing locales covered.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront-format",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/price.js ===============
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

=============== FILE: test/price.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { formatPrice } = require('../src/price');

test('US dollars', () => {
  assert.equal(formatPrice(1234.5, 'USD', 'en-US'), '$1,234.50');
  assert.equal(formatPrice(1250000, 'USD', 'en-US'), '$1,250,000.00');
});

test('UK pounds', () => {
  assert.equal(formatPrice(89.99, 'GBP', 'en-GB'), '£89.99');
});

test('German euros', () => {
  assert.equal(formatPrice(1234.5, 'EUR', 'de-DE'), '1.234,50 €');
});

test('refunds are negative', () => {
  assert.equal(formatPrice(-20, 'USD', 'en-US'), '-$20.00');
});

=============== FILE: docs/india-catalogue-sample.md ===============
# Mumbai catalogue - sample prices (INR)

| SKU          | Item                          | Price (INR) |
|--------------|-------------------------------|------------:|
| TEE-BASIC    | Cotton tee                    |       499   |
| SHOE-RUN-2   | Running shoe                  |      4999   |
| WATCH-S2     | Smart watch                   |     24999.5 |
| ENT-ANNUAL   | Enterprise plan, annual       |   1250000   |
| ENT-5Y       | Enterprise plan, 5-year       |   5625000   |
