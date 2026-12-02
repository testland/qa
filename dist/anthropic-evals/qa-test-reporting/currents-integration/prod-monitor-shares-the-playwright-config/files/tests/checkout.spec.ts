import { test, expect } from '@playwright/test';

test('guest can reach payment step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Widget' }).click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();
  await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
});

test('home page serves the catalogue @prod', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Widget' })).toBeVisible();
});
