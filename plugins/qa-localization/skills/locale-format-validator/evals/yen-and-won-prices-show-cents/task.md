# Add the Japan and Korea storefronts to the money formatter

## Problem Description

Japan (`ja-JP`, JPY) and Korea (`ko-KR`, KRW) storefronts open in January.
Prices come from the pricing service as `{ amountMinor, currency }`, where
`amountMinor` is an integer in the currency's smallest unit - the same integer
the payment provider charges. `formatMoney()` in `src/money.js` turns that into
the string we show in the cart, on the product page and in receipts.

Sample prices exported from the pricing service for the two new markets are in
`fixtures/prices-apac.json`. The Gulf storefronts (BHD, KWD) are on next year's
plan, so I'd rather not have to come back to this function for every new
currency.

## Output Specification

- Make `formatMoney()` correct for the Japan and Korea storefronts without breaking
  the existing ones.
- Add tests to `test/money.test.js` for the new markets using the sample prices.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront-money",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/money.js ===============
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

=============== FILE: test/money.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { formatMoney, cartTotal } = require('../src/money');

test('US dollars', () => {
  assert.equal(formatMoney({ amountMinor: 129999, currency: 'USD' }, 'en-US'), '$1,299.99');
});

test('pounds', () => {
  assert.equal(formatMoney({ amountMinor: 4500, currency: 'GBP' }, 'en-GB'), '£45.00');
});

test('cart total sums minor units', () => {
  const total = cartTotal([
    { amountMinor: 1999, currency: 'USD', qty: 2 },
    { amountMinor: 500, currency: 'USD', qty: 1 },
  ]);
  assert.equal(formatMoney(total, 'en-US'), '$44.98');
});

=============== FILE: fixtures/prices-apac.json ===============
[
  { "sku": "TEE-BASIC", "market": "ja-JP", "currency": "JPY", "amountMinor": 2980 },
  { "sku": "SHOE-RUN-2", "market": "ja-JP", "currency": "JPY", "amountMinor": 15400 },
  { "sku": "TEE-BASIC", "market": "ko-KR", "currency": "KRW", "amountMinor": 29000 },
  { "sku": "SHOE-RUN-2", "market": "ko-KR", "currency": "KRW", "amountMinor": 139000 }
]
