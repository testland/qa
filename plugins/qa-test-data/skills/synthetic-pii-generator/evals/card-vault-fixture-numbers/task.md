# Card vault has one test and one card

## Problem Description

`src/vault.js` is the service that takes a card number from checkout, checks
it, and stores it behind a token. Its whole test suite is one Visa card.
Mastercard 2-series cards are showing up more and more at checkout, and I do
not trust brand detection, the dedup behaviour, or the rejection paths without
real coverage.

I want a shared card fixture module that this suite uses now and that the
checkout team can import into their tests later. It will be committed to the
repository and also loaded into the shared QA environment's vault by the QA
bootstrap.

## Output Specification

1. Add `test/fixtures/cards.js` exporting valid cards for each brand the vault
   supports (Visa, Mastercard including the 2-series range, Amex, Discover),
   with at least two different numbers per brand so dedup tests can tell cards
   apart, plus invalid numbers for each rejection path.
2. Extend `test/vault.test.js` using the fixtures: brand detection for every
   valid card, same card twice gives the same token, different cards of the
   same brand give different tokens, and each rejection path asserts its
   specific code.
3. Do not change `src/vault.js`.
4. Run `npm test` before you finish; everything must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "card-vault",
  "version": "1.6.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/vault.js ===============
'use strict';

const crypto = require('node:crypto');

function luhnValid(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function detectBrand(digits) {
  const p2 = Number(digits.slice(0, 2));
  const p4 = Number(digits.slice(0, 4));
  if (digits.startsWith('4')) return 'visa';
  if ((p2 >= 51 && p2 <= 55) || (p4 >= 2221 && p4 <= 2720)) return 'mastercard';
  if (p2 === 34 || p2 === 37) return 'amex';
  if (digits.startsWith('6011') || digits.startsWith('65') || (p4 >= 6440 && p4 <= 6499)) return 'discover';
  return null;
}

const LENGTHS = { visa: [16], mastercard: [16], amex: [15], discover: [16] };

// Stores a PAN and returns a token. The same PAN always maps to the same
// token, so a customer adding the same card twice gets one stored card.
function tokenize(pan, store) {
  const digits = String(pan).replace(/[\s-]/g, '');
  if (!/^\d+$/.test(digits)) return { ok: false, code: 'NOT_NUMERIC' };
  const brand = detectBrand(digits);
  if (!brand) return { ok: false, code: 'UNSUPPORTED_BRAND' };
  if (!LENGTHS[brand].includes(digits.length)) return { ok: false, code: 'BAD_LENGTH' };
  if (!luhnValid(digits)) return { ok: false, code: 'LUHN_FAILED' };
  const token = 'tok_' + crypto.createHash('sha256').update(digits).digest('hex').slice(0, 24);
  store.set(token, { brand, last4: digits.slice(-4) });
  return { ok: true, token, brand, last4: digits.slice(-4) };
}

module.exports = { tokenize, detectBrand, luhnValid };

=============== FILE: test/vault.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { tokenize } = require('../src/vault');

test('tokenizes a Visa card', () => {
  const result = tokenize('4242 4242 4242 4242', new Map());
  assert.equal(result.ok, true);
  assert.equal(result.brand, 'visa');
  assert.equal(result.last4, '4242');
});
