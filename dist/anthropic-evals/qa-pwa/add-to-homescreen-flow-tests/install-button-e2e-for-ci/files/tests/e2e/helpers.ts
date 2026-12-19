import type { Page } from '@playwright/test';

// Chromium won't fire beforeinstallprompt in headless CI, so fake it.
export async function offerInstall(page: Page) {
  await page.evaluate(() => {
    window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true }));
  });
}
