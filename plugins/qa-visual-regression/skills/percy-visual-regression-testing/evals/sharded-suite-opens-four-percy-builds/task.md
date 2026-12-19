# Every push opens four Percy builds and nobody knows which one to approve

## Problem Description

We split the Playwright suite into four shards last month to get the e2e job
under ten minutes. It worked for runtime, but Percy has been a mess since:
every push now produces four Percy builds, each holding roughly a quarter of
our 122 snapshots, and the Percy status on the PR shows whichever of the four
reported last. On PR 2318 a reviewer approved build #903 and the PR still
showed changes waiting for review from #901. `docs/percy-builds-pr-2318.md` has
the details.

Shards fail on network hiccups a couple of times a week and people use
"Re-run failed jobs" on them, so whatever you set up has to survive that.

One proposal from the team channel:

> Keep the shards for the functional assertions, and add a fifth job that runs
> the whole suite unsharded under Percy. One build, problem solved.

That job would take about 34 minutes, which is what we sharded away from.

## Output Specification

- Change `.github/workflows/e2e.yml` (and anything else you need) so each CI
  run produces exactly one Percy build containing all snapshots from all four
  shards, and that build is completed even when a shard fails.
- Write `docs/percy-sharding.md`: what was wrong, what each change does, what
  a developer should do when one shard fails, and your answer to the proposal.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/e2e.yml ===============
name: e2e

on:
  pull_request:
  push:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    strategy:
      fail-fast: false
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - name: Playwright + Percy (shard ${{ matrix.shard }}/4)
        env:
          PERCY_TOKEN: ${{ secrets.PERCY_TOKEN }}
        run: npx percy exec -- npx playwright test --shard=${{ matrix.shard }}/4
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report-${{ matrix.shard }}
          path: playwright-report/
          retention-days: 7

=============== FILE: package.json ===============
{
  "name": "billing-portal",
  "version": "5.3.2",
  "private": true,
  "scripts": {
    "test:e2e": "playwright test"
  },
  "devDependencies": {
    "@percy/cli": "^1.31.0",
    "@percy/playwright": "^1.0.9",
    "@playwright/test": "^1.56.0"
  }
}

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: { baseURL: 'http://127.0.0.1:4100', trace: 'on-first-retry' },
  webServer: { command: 'npm run start:test', url: 'http://127.0.0.1:4100' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: tests/invoices.spec.ts ===============
import { test, expect } from '@playwright/test';
import percySnapshot from '@percy/playwright';

test('invoice list shows overdue badge', async ({ page }) => {
  await page.goto('/invoices?status=overdue');
  await expect(page.getByRole('row', { name: /INV-20481/ })).toContainText('Overdue');
  await percySnapshot(page, 'Invoices - overdue filter');
});

test('invoice detail', async ({ page }) => {
  await page.goto('/invoices/INV-20481');
  await expect(page.getByRole('heading', { name: 'INV-20481' })).toBeVisible();
  await percySnapshot(page, 'Invoice detail - overdue');
});

=============== FILE: docs/percy-builds-pr-2318.md ===============
# Percy builds for PR 2318, push of 2026-12-08 14:10

| Percy build | Created by | Snapshots | State when we looked |
|-------------|------------|----------:|----------------------|
| #901 | e2e (shard 1) | 31 | 2 changes, unreviewed |
| #902 | e2e (shard 2) | 30 | no changes |
| #903 | e2e (shard 3) | 31 | 1 change, approved |
| #904 | e2e (shard 4) | 30 | no changes |

The PR's Percy status pointed at #904 for ten minutes, then at #901.

Re-run on 2026-12-09: shard 2 failed on a DNS error and was re-run on its
own with "Re-run failed jobs". That produced build #911 with 30 snapshots.
