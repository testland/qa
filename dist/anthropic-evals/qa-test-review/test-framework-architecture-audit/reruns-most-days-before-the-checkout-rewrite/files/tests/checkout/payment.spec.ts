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
