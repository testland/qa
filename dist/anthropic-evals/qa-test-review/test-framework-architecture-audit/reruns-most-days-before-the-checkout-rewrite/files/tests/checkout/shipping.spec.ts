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
