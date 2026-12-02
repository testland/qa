# Send our Playwright runs to Currents

## Problem Description

We want flake rates and slowest-test trends for our Playwright tests, and the
team has settled on Currents for it. Project id is `Rt55pQ`. The record key is
an organisation secret, `CURRENTS_RECORD_KEY`, which every workflow in this
repository can read.

Everything Playwright in this repo runs from the one `playwright.config.ts`:

- `e2e.yml` runs the `e2e` project against the preview build on every pull
  request and on every push to `main`.
- `prod-monitor.yml` runs the `@prod`-tagged checks in the `prod-smoke` project
  against the live shop every ten minutes and pages the on-call engineer when
  they fail. It has been reliable and the on-call rota depends on it, so it
  must keep running and paging exactly as it does now.

Please wire Currents in and tell us what will show up on the dashboard.

## Output Specification

Create `currents.config.ts` and make whatever changes are needed to
`playwright.config.ts`, `package.json` and the workflows under
`.github/workflows/`. In your answer, state which runs will reach Currents and
which will not, and why.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-playwright",
  "private": true,
  "devDependencies": {
    "@playwright/test": "1.49.1"
  }
}

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'e2e',
      grepInvert: /@prod/,
      use: { ...devices['Desktop Chrome'], baseURL: process.env.PREVIEW_URL },
    },
    {
      name: 'prod-smoke',
      grep: /@prod/,
      retries: 0,
      use: { ...devices['Desktop Chrome'], baseURL: 'https://shop.example.com' },
    },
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
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - name: Run E2E
        run: npx playwright test --project=e2e
        env:
          PREVIEW_URL: ${{ vars.PREVIEW_URL }}
      - name: Upload HTML report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/

=============== FILE: .github/workflows/prod-monitor.yml ===============
name: prod-monitor

on:
  schedule:
    - cron: '*/10 * * * *'
  workflow_dispatch:

jobs:
  smoke:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - name: Production smoke
        run: npx playwright test --project=prod-smoke
      - name: Page on-call
        if: failure()
        run: |
          curl -fsS -X POST "$PAGER_WEBHOOK" \
            -H 'Content-Type: application/json' \
            -d '{"summary":"prod-smoke failed","source":"prod-monitor"}'
        env:
          PAGER_WEBHOOK: ${{ secrets.PAGER_WEBHOOK }}

=============== FILE: tests/checkout.spec.ts ===============
import { test, expect } from '@playwright/test';

test('guest can reach payment step', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Widget' }).click();
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();
  await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
});

test('home page serves the catalogue @prod', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Widget' })).toBeVisible();
});
