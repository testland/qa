import { Page, expect } from '@playwright/test';

export const OWNER = { email: 'qa.owner@example.test', password: 'Owner-pass-2026' };

export async function login(page: Page, user = OWNER) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('navigation')).toBeVisible();
}
