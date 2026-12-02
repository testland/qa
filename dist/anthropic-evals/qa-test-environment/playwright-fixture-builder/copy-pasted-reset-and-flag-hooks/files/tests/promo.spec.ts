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
