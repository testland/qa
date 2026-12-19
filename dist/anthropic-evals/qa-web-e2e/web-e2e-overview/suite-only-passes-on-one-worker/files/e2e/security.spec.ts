import { test, expect } from '@playwright/test';
import { login } from './helpers';

test('sign out of all devices', async ({ page }) => {
  await login(page);
  await page.goto('/settings/security');
  await page.getByRole('button', { name: 'Sign out of all devices' }).click();
  await expect(page).toHaveURL(/\/login/);
});

test('change display name', async ({ page }) => {
  await login(page);
  await page.goto('/settings/profile');
  await page.getByLabel('Display name').fill('QA Owner');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved')).toBeVisible();
});
