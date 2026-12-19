# Receipt emails show the wrong order time for customers outside the UK

## Problem Description

Two tickets from the same week, both in `tickets/`:

- SUP-2231: a customer in Tokyo ordered at 14:30 and the receipt says 5:30.
- SUP-2240: a customer in New York ordered on the evening of 3 May and the
  receipt says 4 May.

Receipts are rendered on our servers (which run in UTC) by
`src/receiptEmail.js`, using `formatOrderTime()` from `src/orderTime.js`. The
tests pass in CI. They fail on the laptops of the two developers in Berlin, so
someone pinned `TZ=UTC` in the test script last year.

Every user record has a `locale`, and accounts created since 2024 also have a
`timeZone` captured at signup; older accounts have `timeZone: null`. Sample
records are in `fixtures/users.json`.

## Output Specification

- Fix `src/orderTime.js` and `src/receiptEmail.js` so a receipt tells each
  customer correctly when they placed their order.
- Update `test/orderTime.test.js` (and add tests for the receipt if useful). The
  tests must give the same result on any machine, whatever its time zone.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "receipts",
  "private": true,
  "scripts": { "test": "TZ=UTC node --test" }
}

=============== FILE: src/orderTime.js ===============
'use strict';

function formatOrderTime(isoUtc, locale) {
  return new Date(isoUtc).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}

module.exports = { formatOrderTime };

=============== FILE: src/receiptEmail.js ===============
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

=============== FILE: test/orderTime.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { formatOrderTime } = require('../src/orderTime');

test('formats an order time for a US reader', () => {
  assert.equal(formatOrderTime('2026-05-04T05:30:00Z', 'en-US'), 'May 4, 2026, 5:30 AM');
});

test('formats an order time for a Japanese reader', () => {
  assert.equal(formatOrderTime('2026-05-04T05:30:00Z', 'ja-JP'), '2026/05/04 5:30');
});

=============== FILE: fixtures/users.json ===============
[
  { "id": "u-104", "locale": "ja-JP", "timeZone": "Asia/Tokyo" },
  { "id": "u-221", "locale": "en-US", "timeZone": "America/New_York" },
  { "id": "u-317", "locale": "de-DE", "timeZone": "Europe/Berlin" },
  { "id": "u-009", "locale": "en-GB", "timeZone": null }
]

=============== FILE: tickets/SUP-2231.md ===============
Customer u-104 (Tokyo). Order ORD-88120, placedAt 2026-05-04T05:30:00Z.
"I ordered at 14:30. Your receipt says 2026/05/04 5:30. Which is it?"

=============== FILE: tickets/SUP-2240.md ===============
Customer u-221 (New York). Order ORD-88093, placedAt 2026-05-04T01:10:00Z.
"I ordered Sunday evening, May 3. The receipt says May 4, 2026, 1:10 AM."
