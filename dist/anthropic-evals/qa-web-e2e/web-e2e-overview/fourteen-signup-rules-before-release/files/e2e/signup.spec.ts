import { test, expect } from '@playwright/test';

test('new user can sign up', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Email').fill(`jo+${Date.now()}@example.test`);
  await page.getByLabel('Password').fill('placeholder-pw-42');
  await page.getByLabel('Display name').fill('Jo');
  await page.getByLabel('Username').fill(`jo-${Date.now() % 100000}`);
  await page.getByLabel('Country').selectOption('DE');
  await page.getByLabel('Date of birth').fill('1990-05-01');
  await page.getByLabel('I accept the terms').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Jo' })).toBeVisible();
});
