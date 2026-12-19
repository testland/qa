import { test, expect } from '@playwright/test';

test('icons mirror in Arabic', async ({ page }) => {
  await page.goto('/?lang=ar');
  for (const icon of await page.locator('.icon').all()) {
    const transform = await icon.evaluate((el) => getComputedStyle(el).transform);
    expect(transform).toContain('-1');
  }
});
