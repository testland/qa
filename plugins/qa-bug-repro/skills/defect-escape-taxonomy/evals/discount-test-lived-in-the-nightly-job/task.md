# INC-407 write-up: Black Friday orders got the tier discount twice

## Problem Description

During the Black Friday sale, orders over 500 EUR were charged 10% less than
they should have been: the volume-tier discount was applied twice. The fix
(`e41c09a`) is out. Now I need the write-up for the incident folder explaining
why our test setup let this reach production and what we change so it cannot
happen this way again.

My lead's view from the incident thread is that QA should have had a unit test
for tier and promo stacking, and that we add one to `test/unit` and close it
out. I have not checked whether that is right. The relevant code, tests, CI
config, the introducing and fix diffs, and the thread are below. Both test
folders pass on the current code (`npm test` and `npm run test:contract`).

## Output Specification

Write `docs/incident-writeups/2026-11-27-tier-discount-applied-twice.md`. It must
say:

- why the defect got through, and what category of cause that is;
- the change we make so it cannot get through this way again, in full (code or
  config) with its file path;
- when that change would have stopped `9b2d7f3`;
- the production facts: when it was first seen, how long it was live, and what
  it affected.

The document is shared with the whole engineering org.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-pricing",
  "version": "3.11.2",
  "private": true,
  "scripts": {
    "test": "node --test test/unit/*.test.js",
    "test:contract": "node --test test/contract/*.test.js"
  }
}

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on:
  pull_request:
  schedule:
    - cron: '0 2 * * *'
jobs:
  unit:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm test
  contract:
    if: github.event_name == 'schedule'
    runs-on: ubuntu-24.04
    continue-on-error: true
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm run test:contract

=============== FILE: docs/branch-protection.md ===============
main: required status checks = `ci / unit`. Nightly results post to #ci-nightly.

=============== FILE: src/pricing.js ===============
'use strict';

const TIERS = [{ min: 500, pct: 10 }, { min: 200, pct: 5 }];

function tierDiscount(subtotal) {
  const tier = TIERS.find((t) => subtotal >= t.min);
  return tier ? Math.round(subtotal * tier.pct) / 100 : 0;
}

function orderTotal(lines, { promoPct = 0 } = {}) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const afterTier = subtotal - tierDiscount(subtotal);
  const promo = Math.round(afterTier * promoPct) / 100;
  return Math.round((afterTier - promo) * 100) / 100;
}

module.exports = { tierDiscount, orderTotal };

=============== FILE: test/unit/pricing.test.js ===============
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { tierDiscount } = require('../../src/pricing');

test('no tier below 200', () => assert.equal(tierDiscount(199.99), 0));
test('5% tier from 200', () => assert.equal(tierDiscount(200), 10));
test('10% tier from 500', () => assert.equal(tierDiscount(500), 50));

=============== FILE: test/contract/pricing.contract.test.js ===============
'use strict';
// Pricing rules agreed with finance (FIN-PR-2025-04). Each case is a contract.
const test = require('node:test');
const assert = require('node:assert/strict');
const { orderTotal } = require('../../src/pricing');

test('order of 600 gets the 10% tier once', () => {
  assert.equal(orderTotal([{ price: 600, qty: 1 }]), 540);
});
test('order of 250 gets the 5% tier', () => {
  assert.equal(orderTotal([{ price: 125, qty: 2 }]), 237.5);
});

=============== FILE: patches/9b2d7f3.diff ===============
Black Friday: let promo codes stack with the tier discount
(merged and deployed 2026-11-26T17:45Z)
--- a/src/pricing.js
+++ b/src/pricing.js
@@ -11,6 +11,7 @@ function orderTotal(lines, { promoPct = 0 } = {}) {
   const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
-  const promo = Math.round(subtotal * promoPct) / 100;
-  return Math.round((subtotal - promo - tierDiscount(subtotal)) * 100) / 100;
+  const afterTier = subtotal - tierDiscount(subtotal);
+  const promo = Math.round(afterTier * promoPct) / 100;
+  return Math.round((afterTier - promo - tierDiscount(afterTier)) * 100) / 100;
 }

=============== FILE: patches/e41c09a.diff ===============
Fix double tier discount (deployed 2026-11-28T16:30Z)
--- a/src/pricing.js
+++ b/src/pricing.js
@@ -13,5 +13,5 @@ function orderTotal(lines, { promoPct = 0 } = {}) {
   const promo = Math.round(afterTier * promoPct) / 100;
-  return Math.round((afterTier - promo - tierDiscount(afterTier)) * 100) / 100;
+  return Math.round((afterTier - promo) * 100) / 100;
 }

=============== FILE: notes/incident-thread.md ===============
[Fri 08:10Z] Support: first ticket, customer charged 486 for a 600 order.
[Fri 09:02Z] Lead: confirmed, tier discount applied twice on orders >= 500.
             ~1,150 orders affected so far, finance estimate 61k EUR.
[Fri 09:40Z] Lead: QA should have had a unit test for tier + promo stacking.
             Dana, can you add one to test/unit so we can close this out?
[Fri 10:15Z] Dev: fwiw the contract tests were moved to the nightly back in
             August by Marco, they were slowing PRs down.
[Fri 10:20Z] Dev: and the nightly contract job went red the night 9b2d7f3
             merged. It posts to #ci-nightly, which nobody really reads.
[Sat 16:30Z] Lead: e41c09a deployed, totals correct again.
