import { test, expect, type Page } from '@playwright/test';

// Simulate losing Wi-Fi: every request fails, so the service worker
// has to answer from its caches.
async function goOffline(page: Page) {
  await page.route('**/*', (route) => route.abort('internetdisconnected'));
}

test('orders list still shows when the connection drops', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('order-row')).toHaveCount(3);

  await goOffline(page);
  await page.reload();

  await expect(page.getByTestId('order-row')).toHaveCount(3);
  await expect(page.getByTestId('error-toast')).toBeHidden();
});
