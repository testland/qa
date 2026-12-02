# Turn the INC-415 postmortem draft into the write-up for the incident folder

## Problem Description

Checkout returned 500s for a day and a half for any order using a coupon with
no expiry date. My lead wrote a quick draft right after the fix; it is below.
We now keep one write-up per production bug that got past our tests, and this
one needs turning into that: why our tests let it through, and the one thing
we change so this kind of bug is caught next time. Keep the draft's action
items where they make sense.

The coupon code (current, fixed), its unit tests, the fix diff, the coupon
table schema and the E2E checkout test are below. `npm test` runs the unit
tests; they pass.

## Output Specification

Write `docs/incident-writeups/2026-11-19-null-expiry-coupon-500.md`. It must
contain:

- why the defect got through our tests, and its category;
- the prevention change in full (code or config) and the file it goes in;
- whether and how that change would have caught the defect before `2ad81fe`;
- the action items, reworked from the draft.

The document is shared with the whole engineering org.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "checkout-service",
  "version": "7.4.1",
  "private": true,
  "scripts": { "test": "node --test src/*.test.js" }
}

=============== FILE: docs/postmortems/INC-415-draft.md ===============
# INC-415 (draft): checkout 500s for coupons without an expiry date

**What happened.** On 2026-11-18 the admin tool started letting marketing
create coupons with no expiry date. From 2026-11-19T07:30Z every checkout using
one of them returned 500 (TypeError: Cannot read properties of null (reading
'getTime')). Fixed 2026-11-20T13:10Z in 2ad81fe. About 2,300 failed checkouts
from about 640 customers.

**Why.** Ravi didn't handle null when he wrote applyCoupon, and code review
didn't catch it. Our E2E checkout test only uses WELCOME10, which has an
expiry date.

**Action items**
1. QA: add an E2E checkout test that uses a no-expiry coupon.
2. Ops: Datadog alert on 5xx rate for POST /checkout.
3. Dev: add unit tests for coupons.
4. Everyone: be more careful with nulls; add a null-handling item to the code
   review checklist.

=============== FILE: db/schema.sql ===============
-- coupons.expires_at: NULL means the coupon never expires (since 2025-02).
CREATE TABLE coupons (
  code        TEXT PRIMARY KEY,
  pct         NUMERIC(5,2) NOT NULL,
  expires_at  TIMESTAMPTZ NULL
);

=============== FILE: src/coupons.js ===============
'use strict';

function applyCoupon(total, coupon, now = new Date()) {
  if (coupon.expiresAt !== null && coupon.expiresAt.getTime() < now.getTime()) {
    return { total, applied: false, reason: 'EXPIRED' };
  }
  const discount = Math.round(total * coupon.pct) / 100;
  return { total: Math.round((total - discount) * 100) / 100, applied: true, reason: null };
}

module.exports = { applyCoupon };

=============== FILE: src/coupons.test.js ===============
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { applyCoupon } = require('./coupons');

const now = new Date('2026-11-01T12:00:00Z');

test('applies a coupon that has not expired', () => {
  const coupon = { pct: 10, expiresAt: new Date('2026-12-31T23:59:59Z') };
  assert.deepEqual(applyCoupon(80, coupon, now), { total: 72, applied: true, reason: null });
});

test('rejects an expired coupon', () => {
  const coupon = { pct: 10, expiresAt: new Date('2026-10-31T23:59:59Z') };
  assert.deepEqual(applyCoupon(80, coupon, now), { total: 80, applied: false, reason: 'EXPIRED' });
});

=============== FILE: patches/2ad81fe.diff ===============
Handle coupons without an expiry date (deployed 2026-11-20T13:10Z)
--- a/src/coupons.js
+++ b/src/coupons.js
@@ -3,5 +3,5 @@
 function applyCoupon(total, coupon, now = new Date()) {
-  if (coupon.expiresAt.getTime() < now.getTime()) {
+  if (coupon.expiresAt !== null && coupon.expiresAt.getTime() < now.getTime()) {
     return { total, applied: false, reason: 'EXPIRED' };
   }

=============== FILE: e2e/checkout.spec.ts ===============
import { test, expect } from '@playwright/test';

test('checkout with a coupon', async ({ page }) => {
  await page.goto('/cart?add=SKU-1042');
  await page.getByLabel('Coupon').fill('WELCOME10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.getByRole('button', { name: 'Pay now' }).click();
  await expect(page.getByTestId('order-status')).toHaveText('Payment confirmed');
});
