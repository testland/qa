import { test, expect } from '@playwright/test';

test('update toast offers the new version', async ({ page }) => {
  await page.goto('/');
  const toast = page.getByTestId('update-toast');
  await expect(toast).toBeVisible({ timeout: 15_000 });
  await toast.getByRole('button', { name: 'Refresh' }).click();
  await page.waitForEvent('load');
  await expect(toast).toBeHidden();
});
