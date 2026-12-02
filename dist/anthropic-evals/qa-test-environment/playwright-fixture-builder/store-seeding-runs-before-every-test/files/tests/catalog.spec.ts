import { test, expect } from './fixtures';

test('search finds keyboards', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/search?q=keyboard`);
  await expect(page.getByTestId('result')).toHaveCount(4);
});

test('category filter narrows the list', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/c/displays`);
  await expect(page.getByTestId('result')).toHaveCount(12);
});
