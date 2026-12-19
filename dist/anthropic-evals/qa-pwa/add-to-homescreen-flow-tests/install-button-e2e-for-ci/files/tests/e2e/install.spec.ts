import { test, expect } from '@playwright/test';
import { offerInstall } from './helpers';

test('Install button is hidden until the browser offers install', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('install-pwa')).toBeHidden();
});

test('Install button appears when the browser offers install', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium offers beforeinstallprompt');
  await page.goto('/');
  await offerInstall(page);
  await expect(page.getByTestId('install-pwa')).toBeVisible();
});
