import { test, expect } from '@playwright/test';

// A4 height at 96 CSS px per inch.
const PAGE_HEIGHT_PX = 1123;
const pageOf = (y: number) => Math.floor(y / PAGE_HEIGHT_PX);

test.describe('statement print breaks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/statements/stmt-long/print');
    await page.emulateMedia({ media: 'print' });
  });

  test('totals block stays on one page', async ({ page }) => {
    const box = await page.locator('.totals').boundingBox();
    expect(box).not.toBeNull();
    expect(pageOf(box!.y)).toBe(pageOf(box!.y + box!.height));
  });

  test('each account section starts lower than the previous page', async ({ page }) => {
    const tops = await page.locator('section.account').evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().top + window.scrollY),
    );
    for (let i = 1; i < tops.length; i++) {
      expect(pageOf(tops[i])).toBeGreaterThanOrEqual(pageOf(tops[i - 1]));
    }
  });

  test('screen chrome is hidden when printing', async ({ page }) => {
    await expect(page.locator('.app-nav')).toBeHidden();
    await expect(page.locator('.toolbar')).toBeHidden();
  });
});
