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
