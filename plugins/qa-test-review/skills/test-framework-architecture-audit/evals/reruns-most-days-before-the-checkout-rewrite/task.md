# Structural audit of the storefront Playwright framework before the checkout rewrite

## Problem Description

Most days somebody re-runs the end-to-end job before a merge goes through, and
it has been that way for months. Next quarter we rewrite checkout, which means
touching most of these files anyway, so before we start we want an audit of how
the framework itself is built: what is structurally wrong, with evidence, and in
what order to fix it.

The relevant part of the framework is below: config, global setup, the checkout
page object, and the specs for checkout and cart. `docs/test-conventions.md` is
what new joiners are told to follow.

## Output Specification

Write `audit/framework-audit.md`: the findings with file and line evidence, what
to change for each, and the order to fix them in. Do not modify any of the
existing files.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/test-conventions.md ===============
# Test conventions

1. Specs reach the UI through the page objects in `pages/`.
2. Locate elements by role or label; use `data-testid` only where no role fits.
3. Page objects never assert.

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  globalSetup: './tests/global-setup.ts',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [['junit', { outputFile: 'results/junit.xml' }], ['html', { open: 'never' }]],
  use: { baseURL: process.env.BASE_URL, trace: 'on-first-retry' },
});

=============== FILE: tests/global-setup.ts ===============
export default async function globalSetup() {
  // Preview environments take a moment to come up after deploy.
  await new Promise((resolve) => setTimeout(resolve, 5000));
}

=============== FILE: pages/CheckoutPage.ts ===============
import { Page } from '@playwright/test';
import { ConfirmationPage } from './ConfirmationPage';

export class CheckoutPage {
  constructor(private readonly page: Page) {}

  async chooseStandardShipping() {
    await this.page.getByLabel('Standard (3-5 days)').check();
    await this.page.waitForTimeout(1500); // shipping quote recalculates
  }

  async payWithCard(cardNumber: string) {
    await this.page.getByLabel('Card number').fill(cardNumber);
    await this.page.getByRole('button', { name: 'Pay now' }).click({ timeout: 20_000 });
    return new ConfirmationPage(this.page);
  }

  async promoApplied() {
    return this.page.getByRole('status').isVisible();
  }
}

=============== FILE: tests/checkout/shipping.spec.ts ===============
import { test, expect } from '@playwright/test';
import { CheckoutPage } from '../../pages/CheckoutPage';

test('standard shipping adds the quoted fee', async ({ page }) => {
  await page.goto('/checkout?cart=demo-2-items');
  const checkout = new CheckoutPage(page);

  await checkout.chooseStandardShipping();

  await expect(page.getByTestId('shipping-fee')).toHaveText('€4.90');
});

test('express shipping is offered for addresses in the capital', async ({ page }) => {
  await page.goto('/checkout?cart=demo-2-items&zip=10115');
  await page.waitForTimeout(2000); // address lookup
  await expect(page.getByLabel('Express (next day)')).toBeEnabled({ timeout: 10_000 });
});

=============== FILE: tests/checkout/payment.spec.ts ===============
import { test, expect } from '@playwright/test';
import { CheckoutPage } from '../../pages/CheckoutPage';

// The payment sandbox is slow; retrying just makes the run longer.
test.describe.configure({ retries: 0 });

test('card payment reaches the confirmation page', async ({ page }) => {
  await page.goto('/checkout?cart=demo-2-items');
  const checkout = new CheckoutPage(page);
  await checkout.chooseStandardShipping();

  const confirmation = await checkout.payWithCard('4242424242424242');

  await page.waitForTimeout(3000); // sandbox callback
  await expect(confirmation.heading()).toHaveText('Thank you for your order');
});

test('promo code shows the discount banner', async ({ page }) => {
  await page.goto('/checkout?cart=demo-2-items');
  await page.getByLabel('Promo code').fill('WINTER10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.waitForTimeout(1000);
  const checkout = new CheckoutPage(page);
  expect(await checkout.promoApplied()).toBe(true);
});

=============== FILE: tests/cart/cart.spec.ts ===============
import { test, expect } from '@playwright/test';

test('removing the last item empties the cart', async ({ page }) => {
  await page.goto('/cart?cart=demo-1-item');
  await page.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Your cart is empty')).toBeVisible({ timeout: 15_000 });
});

test('the cart badge counts the items', async ({ page }) => {
  await page.goto('/cart?cart=demo-2-items');
  expect(await page.getByTestId('cart-badge').textContent()).toBe('2');
});
