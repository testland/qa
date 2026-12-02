# Suite spends a third of CI logging in, and profile tests flake on 4 workers

## Problem Description

Every spec in our Playwright suite opens with a `beforeEach` that logs in
through the login form as the shared QA account. Login takes about two
seconds and we have around 140 tests, so roughly a third of the CI run is
spent typing a password.

Separately, since CI moved to four workers, the profile and notification
specs fail now and then with things like:

```
Error: expect(locator).toHaveText(expected)
Expected: "QA Shopper"
Received: "Night Owl"
```

They always pass on a laptop with one worker.

The test environment exposes `POST /api/test-support/users`, which creates a
fresh verified account and returns its email and password; it is cheap and
only exists in test environments (see `tests/support/test-api.ts`).

## Output Specification

- Add `tests/fixtures.ts` and change the specs to use it so that logging in
  stops costing two seconds per test and the flaky failures cannot happen,
  with CI still on four fully parallel workers.
- Keep every existing test and assertion.
- Do not change the application; you may change `playwright.config.ts`,
  `.gitignore` and anything under `tests/`.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: process.env.CI ? 4 : undefined,
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
  },
});

=============== FILE: .gitignore ===============
node_modules/
test-results/
playwright-report/

=============== FILE: tests/support/login.ts ===============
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

=============== FILE: tests/support/test-api.ts ===============
import type { APIRequestContext } from '@playwright/test';

export type TestAccount = { email: string; password: string };

// Test environments only. Creates a verified account with default settings
// (display name "QA Shopper", timezone UTC, weekly digest on).
export async function createTestUser(request: APIRequestContext, label: string): Promise<TestAccount> {
  const res = await request.post('/api/test-support/users', { data: { label } });
  if (!res.ok()) throw new Error(`createTestUser failed: ${res.status()}`);
  return res.json();
}

=============== FILE: tests/profile.spec.ts ===============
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

=============== FILE: tests/notifications.spec.ts ===============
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

=============== FILE: tests/invoices.spec.ts ===============
import { test, expect } from '@playwright/test';
import { login } from './support/login';

test.beforeEach(async ({ page }) => {
  await login(page);
});

test('lists invoices newest first', async ({ page }) => {
  await page.goto('/billing/invoices');
  await expect(page.getByRole('row').nth(1)).toContainText('2026');
});
