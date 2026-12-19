import { test, expect } from '@playwright/test';

test('home hero', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('hero')).toHaveScreenshot('home-hero-1280.png');
});
