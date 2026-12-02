import { test, expect } from '@playwright/test';
import { login } from './support/login';

test.beforeEach(async ({ page }) => {
  await login(page);
});

test('lists invoices newest first', async ({ page }) => {
  await page.goto('/billing/invoices');
  await expect(page.getByRole('row').nth(1)).toContainText('2026');
});
