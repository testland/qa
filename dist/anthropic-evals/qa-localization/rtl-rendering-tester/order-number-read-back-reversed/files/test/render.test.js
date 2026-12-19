'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderShippedEmail } = require('../src/render');

const order = { number: '4417 2208 93', carrier: 'DHL Express' };

test('english email names the order and the carrier', () => {
  const html = renderShippedEmail(order, 'en');
  assert.match(html, /Your order 4417 2208 93 has shipped with DHL Express\./);
});

test('arabic email is right-to-left', () => {
  assert.match(renderShippedEmail(order, 'ar'), /<html lang="ar" dir="rtl">/);
});

test('hebrew email is right-to-left', () => {
  assert.match(renderShippedEmail(order, 'he'), /<html lang="he" dir="rtl">/);
});

test('arabic email contains the order number', () => {
  assert.ok(renderShippedEmail(order, 'ar').includes('4417 2208 93'));
});
