import { test, expect } from '@playwright/test';

test('site works offline', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.reload();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Upcoming trips' })).toBeVisible();
});
