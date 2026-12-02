import { test, expect } from '@playwright/test';

test('adds an item and shows the subtotal', async ({ page }) => {
  await page.goto('/products/widget-1');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/cart');
  await expect(page.getByTestId('subtotal')).toHaveText('$19.00');
});
