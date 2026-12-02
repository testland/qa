# Add mutation testing, the ZAP scan and Firefox/WebKit to CI

## Problem Description

Three requests for our storefront CI landed in the same week:

- the test guild wants Stryker mutation testing running in CI;
- security wants the ZAP baseline scan they gave us (`scripts/zap-baseline.sh`)
  running against staging in CI;
- product wants Firefox and WebKit covered by the end-to-end suite, not just
  Chromium.

All of the commands work locally. `docs/ci-timings.md` has the timings I
measured, and `.github/workflows/ci.yml` is the only workflow we have. Please
wire all three in.

## Output Specification

Change `.github/workflows/ci.yml`, adding further workflow files under
`.github/workflows/` if you want them, and write `CI-CHANGES.md` describing
what now runs on each trigger and why. Do not change `scripts/` or
`playwright.config.ts`.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on:
  pull_request:
  push:
    branches: [main]

env:
  STAGING_TOKEN: ${{ secrets.STAGING_TOKEN }}

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint

  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run test:unit

  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test --project=chromium

  staging-smoke:
    if: github.event_name == 'push'
    needs: [unit, e2e]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test --project=chromium --grep @smoke
        env:
          BASE_URL: https://staging.storefront.example.test

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:4173' },
  // Signs in against staging with STAGING_TOKEN when BASE_URL points there.
  globalSetup: './e2e/global-setup.ts',
  webServer: process.env.BASE_URL ? undefined : { command: 'npm run preview', url: 'http://localhost:4173' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});

=============== FILE: scripts/zap-baseline.sh ===============
#!/usr/bin/env bash
# Baseline passive scan of staging. Needs STAGING_TOKEN to reach signed-in pages.
set -euo pipefail
docker run --rm -t \
  -e ZAP_AUTH_HEADER_VALUE="Bearer ${STAGING_TOKEN}" \
  ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
  -t https://staging.storefront.example.test

=============== FILE: docs/ci-timings.md ===============
# CI timings (measured 2026-11-24)

| Job | Wall clock |
|---|---:|
| lint | 1 min |
| unit | 2 min |
| e2e, chromium, 44 specs | 9 min |
| e2e, firefox (measured locally) | 12 min |
| e2e, webkit (measured locally) | 14 min |
| Stryker, whole repo (measured locally) | 70 min |
| ZAP baseline against staging | 6 min |

A pull request currently gets its result in about 10 minutes.
