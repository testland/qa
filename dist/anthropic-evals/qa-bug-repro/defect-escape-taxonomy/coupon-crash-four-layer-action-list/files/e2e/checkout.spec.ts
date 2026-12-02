import { test, expect } from '@playwright/test';

test('checkout with a coupon', async ({ page }) => {
  await page.goto('/cart?add=SKU-1042');
  await page.getByLabel('Coupon').fill('WELCOME10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.getByRole('button', { name: 'Pay now' }).click();
  await expect(page.getByTestId('order-status')).toHaveText('Payment confirmed');
});
