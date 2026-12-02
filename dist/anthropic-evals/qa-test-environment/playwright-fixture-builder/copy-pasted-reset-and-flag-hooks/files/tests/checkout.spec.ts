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
