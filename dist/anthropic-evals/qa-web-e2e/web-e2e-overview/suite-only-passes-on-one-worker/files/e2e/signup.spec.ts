import { test, expect } from '@playwright/test';

test('new user can sign up', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Email').fill('qa.signup@example.test');
  await page.getByLabel('Password').fill('Signup-pass-2026');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
});
