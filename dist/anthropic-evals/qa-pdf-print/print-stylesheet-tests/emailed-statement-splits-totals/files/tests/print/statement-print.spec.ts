import { test, expect } from '@playwright/test';

test('screen chrome is hidden when printing', async ({ page }) => {
  await page.goto('/statements/stmt-long/print');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.app-nav')).toBeHidden();
  await expect(page.locator('.toolbar')).toBeHidden();
});

test('short statement prints on one page', async ({ page }) => {
  await page.goto('/statements/stmt-short/print');
  const pdf = await page.pdf({ preferCSSPageSize: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  expect(pages).toBe(1);
});
