import { test, expect } from '@playwright/test';

test('first visit precaches the shell under the current version', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(['app-v41']);
});
