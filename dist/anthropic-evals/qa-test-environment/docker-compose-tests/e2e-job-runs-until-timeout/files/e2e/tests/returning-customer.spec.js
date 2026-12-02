const { test, expect } = require('@playwright/test');

test('seeds a returning customer', async ({ request, page }) => {
  const res = await request.post('/api/test-support/customers', {
    data: { email: 'returning.customer@example.test', name: 'Returning Customer', orders: 3 },
  });
  expect(res.status()).toBe(201);

  await page.goto('/login?as=returning.customer@example.test');
  await expect(page.getByText('Welcome back')).toBeVisible();
});
