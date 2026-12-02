import { test, expect } from '@playwright/test';
import { seedCustomer } from './fixtures/customers';

test.describe('checkout', () => {

  test('applies saved card', async ({ page }) => {
    const customer = await seedCustomer('saved-card');
    await page.goto(`/login?as=${customer.id}`);
    await page.goto('/cart?add=SKU-1042');
    await page.getByRole('button', { name: 'Checkout' }).click();
    await page.getByRole('radio', { name: /Visa ending 4242/ }).check();
    await page.getByRole('button', { name: 'Pay now' }).click();
    await page.waitForTimeout(1500);
    const status = await page.getByTestId('order-status').textContent();
    expect(status).toBe('Payment confirmed');
  });

  test('shows empty cart message', async ({ page }) => {
    await page.goto('/cart');
    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });
});
