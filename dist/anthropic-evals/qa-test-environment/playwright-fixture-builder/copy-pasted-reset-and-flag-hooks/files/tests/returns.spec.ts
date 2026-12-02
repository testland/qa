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
