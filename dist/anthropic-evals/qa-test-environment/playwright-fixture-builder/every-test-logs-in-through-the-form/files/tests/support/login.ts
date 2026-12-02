import type { Page } from '@playwright/test';

export const QA_USER = {
  email: 'qa-shared@example.test',
  password: process.env.QA_PASSWORD ?? 'local-only-password',
};

export async function login(page: Page, user = QA_USER) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('/home');
}
