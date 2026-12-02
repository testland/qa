import { test, expect } from '@playwright/test';
import { login } from './support/login';

test.beforeEach(async ({ page }) => {
  await login(page);
});

test('weekly digest is on by default', async ({ page }) => {
  await page.goto('/settings/notifications');
  await expect(page.getByLabel('Weekly digest')).toBeChecked();
});

test('turns the weekly digest off', async ({ page }) => {
  await page.goto('/settings/notifications');
  await page.getByLabel('Weekly digest').uncheck();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Preferences saved')).toBeVisible();
  await page.getByLabel('Weekly digest').check();
  await page.getByRole('button', { name: 'Save' }).click();
});
