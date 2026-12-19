import { test } from '@playwright/test';
import percySnapshot from '@percy/playwright';

const pages = [
  { path: '/', name: 'Home' },
  { path: '/c/running-shoes', name: 'Category - running shoes' },
  { path: '/p/trail-runner-4', name: 'Product - Trail Runner 4' },
  { path: '/cart', name: 'Cart - empty' },
];

for (const { path, name } of pages) {
  test(`visual: ${name}`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('main').waitFor();
    await percySnapshot(page, name);
  });
}
