import { test, expect } from '@playwright/test';
import { login } from './support/login';

test.beforeEach(async ({ page }) => {
  await login(page);
});

test('shows the default display name', async ({ page }) => {
  await page.goto('/settings/profile');
  await expect(page.getByTestId('header-name')).toHaveText('QA Shopper');
});

test('renames the account', async ({ page }) => {
  await page.goto('/settings/profile');
  await page.getByLabel('Display name').fill('Night Owl');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByTestId('header-name')).toHaveText('Night Owl');
  await page.getByLabel('Display name').fill('QA Shopper');
  await page.getByRole('button', { name: 'Save' }).click();
});
