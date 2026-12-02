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
