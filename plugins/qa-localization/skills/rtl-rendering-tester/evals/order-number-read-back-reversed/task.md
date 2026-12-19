# Arabic and Hebrew customers read their order number back in the wrong order

## Problem Description

Support ticket CS-5521, details in `tickets/CS-5521.md`. Customers who get the
"order shipped" email in Arabic or Hebrew read their order number to support with
the digit groups in the wrong order, so support cannot find the order, and some
of them dial the support line with its groups jumbled.

The email is built by `renderShippedEmail()` in `src/render.js` from the
templates in `src/messages.js`. The order number and the support number are
printed with spaces between digit groups on purpose (that is how they appear on
the packing slip and on the phone menu), so I don't want to change how they are
written. The English email is fine.

## Output Specification

- Fix `src/render.js` (and `src/messages.js` if you need to) so the order number
  and the support phone number read correctly in the Arabic and Hebrew emails.
- Add tests to `test/render.test.js` that would fail if this came back.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shipping-emails",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/messages.js ===============
'use strict';

module.exports = {
  en: {
    shipped: 'Your order {orderNumber} has shipped with {carrier}.',
    help: 'Questions? Call us on {phone}.',
  },
  ar: {
    shipped: 'تم شحن طلبك {orderNumber} عبر {carrier}.',
    help: 'لديك سؤال؟ اتصل بنا على {phone}.',
  },
  he: {
    shipped: 'ההזמנה שלך {orderNumber} נשלחה באמצעות {carrier}.',
    help: 'שאלות? התקשרו אלינו {phone}.',
  },
};

=============== FILE: src/render.js ===============
'use strict';

const messages = require('./messages');

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur']);
const SUPPORT_PHONE = '+44 20 7946 0958';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => escapeHtml(values[key]));
}

function renderShippedEmail(order, lang) {
  const m = messages[lang] ? messages[lang] : messages.en;
  const code = messages[lang] ? lang : 'en';
  const dir = RTL_LANGS.has(code) ? 'rtl' : 'ltr';
  const values = { orderNumber: order.number, carrier: order.carrier, phone: SUPPORT_PHONE };
  return [
    `<!doctype html><html lang="${code}" dir="${dir}"><body>`,
    `<p>${fill(m.shipped, values)}</p>`,
    `<p>${fill(m.help, values)}</p>`,
    '</body></html>',
  ].join('\n');
}

module.exports = { renderShippedEmail, SUPPORT_PHONE };

=============== FILE: test/render.test.js ===============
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

=============== FILE: tickets/CS-5521.md ===============
# CS-5521 - order numbers read back wrong (Arabic, Hebrew)

- Order 4417 2208 93, Arabic email. Customer read it to the agent as
  "93 2208 4417". Agent found nothing under that number.
- Order 5120 0077 14, Hebrew email. Customer read it as "14 0077 5120".
- Two Arabic customers said the phone number "doesn't work"; one read it out
  as "0958 7946 20 44+".

Same orders look correct in the English email and on the packing slip.
