import { test, expect } from '@playwright/test';

test('SAML user is sent to the identity provider', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('sso-legacy@example.com');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/sso\/redirect/);
});
