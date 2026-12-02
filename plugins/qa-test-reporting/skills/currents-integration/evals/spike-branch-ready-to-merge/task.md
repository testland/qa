# Turn last week's dashboard spike into something we can merge

## Problem Description

Last week one of us spent a day trying Currents on the account-settings
Playwright suite (180 tests). It worked from a laptop and the team liked the
dashboard, so we're keeping it. The spike branch changed `playwright.config.ts`
and added `currents.config.ts`; the workflow on the branch is still the one
from `main`. The spike notes are below.

Please take the branch the rest of the way: CI should report every pull-request
run and every push to `main` to the dashboard. The record key is now stored as
the repository secret `CURRENTS_RECORD_KEY`; the project id is `Kp20xa`.

## Output Specification

Deliver the final `playwright.config.ts`, `currents.config.ts`,
`.github/workflows/e2e.yml` and `package.json` as they should be merged. In
your answer, say what you changed relative to the spike and why, including
anything from the spike notes you did not follow.

## Input Files

Extract the following files before beginning.

=============== FILE: SPIKE-NOTES.md ===============
# Currents spike

- `npm i -D @currents/playwright`, added currents.config.ts, swapped the
  reporter in playwright.config.ts. Ran `npx playwright test` locally and the
  run showed up on the dashboard within seconds.
- Key is in currents.config.ts for now so it just works when you run it.
- TODO CI. I think we can drop the playwright-report upload from the workflow
  now, the dashboard has everything and the artifact is ~300 MB per run.

=============== FILE: package.json ===============
{
  "name": "account-settings-e2e",
  "private": true,
  "devDependencies": {
    "@playwright/test": "1.49.1",
    "@currents/playwright": "1.9.2"
  }
}

=============== FILE: currents.config.ts ===============
import { CurrentsConfig } from '@currents/playwright';

const config: CurrentsConfig = {
  recordKey: 'cK7pQ2vX9mWb4RtZ',
  projectId: 'Kp20xa',
};

export default config;

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';
import { currentsReporter } from '@currents/playwright';

export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 2 : 0,
  reporter: [currentsReporter()],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:4000',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: .github/workflows/e2e.yml ===============
name: e2e

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read
  checks: write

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
        run: npx playwright test
      - name: Publish test results
        if: always()
        uses: dorny/test-reporter@v1
        with:
          name: E2E results
          path: results/junit.xml
          reporter: java-junit
      - name: Upload HTML report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
