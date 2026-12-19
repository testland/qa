import { test, expect } from '@playwright/test';

test('monthly report loads', async ({ page }) => {
  await page.goto('/reports/2026-11');
  await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();
});
