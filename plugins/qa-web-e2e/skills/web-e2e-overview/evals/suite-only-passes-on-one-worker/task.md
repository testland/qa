# E2E suite only passes with one worker, CI takes 19 minutes

## Problem Description

In October someone set `workers: 1` in `playwright.config.ts` because the E2E
suite was flaky in CI. It has been stable since, but the job now takes about 19
minutes and the suite keeps growing. With 4 workers it used to finish in about 5
minutes and fail somewhere different every time: "email already registered",
"project Q3 Roadmap not found", and specs suddenly landing on the login page
halfway through.

Get the suite running on 4 workers in CI and passing reliably. The app's
test-only API (see `docs/test-api.md`) is available in CI and locally.

## Output Specification

- Update `playwright.config.ts`, the specs under `e2e/` and `e2e/helpers.ts`
  as needed (add fixture or setup files if you want).
- In your answer, explain what made each of the three failure messages happen
  under parallel workers.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 1, // flaky with more workers, see #812
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: e2e/helpers.ts ===============
import { Page, expect } from '@playwright/test';

export const OWNER = { email: 'qa.owner@example.test', password: 'Owner-pass-2026' };

export async function login(page: Page, user = OWNER) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('navigation')).toBeVisible();
}

=============== FILE: e2e/signup.spec.ts ===============
import { test, expect } from '@playwright/test';

test('new user can sign up', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Email').fill('qa.signup@example.test');
  await page.getByLabel('Password').fill('Signup-pass-2026');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
});

=============== FILE: e2e/projects.spec.ts ===============
import { test, expect } from '@playwright/test';
import { login } from './helpers';

test.beforeEach(async ({ page }) => { await login(page); });

test('create project', async ({ page }) => {
  await page.goto('/projects/new');
  await page.getByLabel('Name').fill('Q3 Roadmap');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('heading', { name: 'Q3 Roadmap' })).toBeVisible();
});

test('rename project', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('link', { name: 'Q3 Roadmap' }).click();
  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByLabel('Name').fill('Q3 Plan');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Q3 Plan' })).toBeVisible();
});

test('archive project', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('link', { name: 'Q3 Plan' }).click();
  await page.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByText('Project archived')).toBeVisible();
});

=============== FILE: e2e/security.spec.ts ===============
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

=============== FILE: docs/test-api.md ===============
# Test-only API (enabled when APP_ENV=test)

- `POST /api/test/users` - body `{ "email"?: string }`. Creates a verified user.
  Without an email it generates a unique one. Returns `{ email, password }`.
- `POST /api/test/projects` - body `{ "ownerEmail": string, "name": string }`.
  Creates a project for that user. Returns `{ id, name }`.
- `POST /api/auth/login` - body `{ email, password }`. Sets the session cookie
  on the response, like the login form does.
- Signing up through the UI with an email that already exists fails with
  "email already registered". The database is not reset between runs.
