# Hook the checkout Playwright suite up to Currents

## Problem Description

The checkout E2E suite (about 340 Playwright tests, Chromium and WebKit) has
been flaky for months and nobody can say which tests are the worst offenders or
whether things are getting better. We've bought a Currents seat for it. The
plan is that whoever is on triage starts from the Currents dashboard when a CI
run goes red, and that we use it to rank tests by flake rate.

Currents details: project id `Zq81Kd`; the record key is already stored as the
repository secret `CURRENTS_RECORD_KEY`.

Context you need: last year our GitHub-hosted runners kept running out of disk
during this job (INFRA-412), which is why everything in `use` got switched off.
The runners still have only around 14 GB free, so don't make the job
heavier than it has to be. Keep the HTML report we already upload; people use
it when they can't get to a dashboard.

## Output Specification

1. `currents.config.ts` at the repository root.
2. Updated `playwright.config.ts`.
3. Updated `.github/workflows/e2e.yml` so CI runs report to Currents.
4. `package.json` with whatever the integration needs.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "checkout-e2e",
  "private": true,
  "scripts": {
    "test:e2e": "playwright test"
  },
  "devDependencies": {
    "@playwright/test": "1.49.1"
  }
}

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    // INFRA-412: runners kept filling their disks. Off until further notice.
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});

=============== FILE: .github/workflows/e2e.yml ===============
name: e2e

on:
  pull_request:
  push:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 45
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npx playwright install --with-deps chromium webkit
      - name: Run E2E
        run: npx playwright test
        env:
          BASE_URL: http://localhost:3000
      - name: Upload HTML report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7

=============== FILE: tests/cart.spec.ts ===============
import { test, expect } from '@playwright/test';

test('adds an item and shows the subtotal', async ({ page }) => {
  await page.goto('/products/widget-1');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto('/cart');
  await expect(page.getByTestId('subtotal')).toHaveText('$19.00');
});
