import { test, expect } from '@playwright/test';

test('revenue report renders', async ({ page }) => {
  await page.route('**/api/revenue*', (route) =>
    route.fulfill({ path: 'tests/fixtures/revenue-12m.json' }),
  );
  await page.goto('/reports/revenue');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveScreenshot('revenue-report.png');
});
