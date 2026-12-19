import { test, expect } from '@playwright/test';

test('dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveScreenshot('dashboard-1280.png');
});

test('activity', async ({ page }) => {
  await page.goto('/activity');
  await expect(page.getByRole('feed')).toBeVisible();
  await expect(page).toHaveScreenshot('activity-1280.png');
});

test('settings', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page).toHaveScreenshot('settings-1280.png');
});

test('button states', async ({ page }) => {
  await page.goto('/__visual/buttons');
  await expect(page.getByTestId('button-matrix')).toHaveScreenshot('button-states.png');
});
