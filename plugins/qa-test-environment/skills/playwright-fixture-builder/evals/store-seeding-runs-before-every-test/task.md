# Store seeding runs before every test and parallel is switched off

## Problem Description

Our storefront specs share one fixture, `shop`, in `tests/fixtures.ts`. For
every single test it seeds a whole store through the test-support API (200
products with categories and prices, about three seconds), creates a cart,
and deletes the store afterwards. With 60 tests that is three minutes of
seeding per run.

We also had to pin CI to one worker: with four workers the runs failed with
`409 Conflict: store "qa-store" already exists` and with carts showing items
another test added.

Each CI run gets its own test environment, so nothing outside the run uses
these stores.

## Output Specification

- Rework `tests/fixtures.ts` so seeding no longer costs three seconds per
  test, and set `playwright.config.ts` back to four fully parallel workers in
  CI without the conflicts coming back.
- The specs should keep working with at most a change to which fixture names
  they destructure; keep every test and assertion.
- Do not change `tests/support/seed-api.ts` or the application.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  // Back to 4 once seeding is parallel-safe.
  workers: 1,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
  },
});

=============== FILE: tests/support/seed-api.ts ===============
import type { APIRequestContext } from '@playwright/test';

// Test-support endpoints. Store slugs must be unique within the environment
// (409 otherwise). Seeding a store takes about 3 s.
export async function seedStore(request: APIRequestContext, slug: string): Promise<void> {
  const res = await request.post('/api/test-support/stores', { data: { slug, products: 200 } });
  if (!res.ok()) throw new Error(`seedStore ${slug}: ${res.status()} ${await res.text()}`);
}

export async function deleteStore(request: APIRequestContext, slug: string): Promise<void> {
  await request.delete(`/api/test-support/stores/${slug}`);
}

export async function createCart(request: APIRequestContext, slug: string): Promise<string> {
  const res = await request.post(`/api/test-support/stores/${slug}/carts`);
  return (await res.json()).cartId;
}

export async function deleteCart(request: APIRequestContext, slug: string, cartId: string): Promise<void> {
  await request.delete(`/api/test-support/stores/${slug}/carts/${cartId}`);
}

=============== FILE: tests/fixtures.ts ===============
import { test as base } from '@playwright/test';
import { seedStore, deleteStore, createCart } from './support/seed-api';

type Shop = { storeSlug: string; cartId: string };

export const test = base.extend<{ shop: Shop }>({
  shop: async ({ request }, use) => {
    const storeSlug = 'qa-store';
    await seedStore(request, storeSlug);
    const cartId = await createCart(request, storeSlug);
    await use({ storeSlug, cartId });
    await deleteStore(request, storeSlug); // also deletes its carts
  },
});

export { expect } from '@playwright/test';

=============== FILE: tests/catalog.spec.ts ===============
import { test, expect } from './fixtures';

test('search finds keyboards', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/search?q=keyboard`);
  await expect(page.getByTestId('result')).toHaveCount(4);
});

test('category filter narrows the list', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/c/displays`);
  await expect(page.getByTestId('result')).toHaveCount(12);
});

=============== FILE: tests/cart.spec.ts ===============
import { test, expect } from './fixtures';

test('adds an item to the cart', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/p/KB-101?cart=${shop.cartId}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

test('empty cart shows the empty state', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/cart/${shop.cartId}`);
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});

test('coupon applies to the cart total', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/p/MN-270?cart=${shop.cartId}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto(`/s/${shop.storeSlug}/cart/${shop.cartId}`);
  await page.getByLabel('Coupon').fill('TEN');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByTestId('cart-total')).toHaveText('£170.10');
});
