# Copy-pasted reset and flag hooks in every checkout spec

## Problem Description

Every spec in `tests/` starts with the same two hooks: reset the database
through the test-support API before each test, and clear any feature flags
the test switched on after it. Tests that need a flag call the flags endpoint
directly.

`returns.spec.ts` was added last month and was flaky for a week before anyone
noticed its author had copied only the flags hook and not the reset, so it saw
whatever the previous test on that worker left in the database. We have about
twenty more specs to write this quarter and do not want to depend on people
copying the right block.

## Output Specification

- Add `tests/fixtures.ts` and move the shared setup and teardown there; the
  specs import `test` and `expect` from it and lose their hooks.
- Make it impossible for a new spec to run without the database reset, and
  make flags set by one test unable to leak into the next.
- Keep every test and assertion. Do not change the application or
  `playwright.config.ts`.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: process.env.CI ? 4 : undefined,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000' },
});

=============== FILE: tests/checkout.spec.ts ===============
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test-support/reset-db');
});

test.afterEach(async ({ request }) => {
  await request.delete('/api/test-support/flags');
});

test('classic checkout has three steps', async ({ page }) => {
  await page.goto('/checkout');
  await expect(page.getByTestId('checkout-step')).toHaveCount(3);
});

test('new checkout opens the receipt in a new tab', async ({ page, context, request }) => {
  await request.put('/api/test-support/flags', { data: { new_checkout: true } });
  await page.goto('/checkout');
  await page.getByRole('button', { name: 'Place order' }).click();
  const receipt = await context.waitForEvent('page');
  await expect(receipt.getByRole('heading')).toHaveText('Receipt');
  await context.close();
});

=============== FILE: tests/promo.spec.ts ===============
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test-support/reset-db');
});

test.afterEach(async ({ request }) => {
  await request.delete('/api/test-support/flags');
});

test('promo field is hidden without the flag', async ({ page }) => {
  await page.goto('/checkout');
  await expect(page.getByLabel('Promo code')).toHaveCount(0);
});

test('promo code reduces the total', async ({ page, request }) => {
  await request.put('/api/test-support/flags', { data: { new_checkout: true, promo_codes: true } });
  await page.goto('/checkout');
  await page.getByLabel('Promo code').fill('TEN');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByTestId('total')).toHaveText('£45.00');
});

=============== FILE: tests/returns.spec.ts ===============
import { test, expect } from '@playwright/test';

test.afterEach(async ({ request }) => {
  await request.delete('/api/test-support/flags');
});

test('a delivered order can be returned', async ({ page, context, request }) => {
  await request.put('/api/test-support/flags', { data: { self_service_returns: true } });
  await page.goto('/orders/seeded-delivered-order');
  await page.getByRole('button', { name: 'Return items' }).click();
  await expect(page.getByText('Return label created')).toBeVisible();
  await context.close();
});
