# Move the test pipeline off the Jenkins box onto GitHub Actions

## Problem Description

The orders service still builds on a single Jenkins agent that runs every stage
one after another, so a pull request waits about 55 minutes for a result. The
agent is being decommissioned at the end of the month and we are moving to
GitHub Actions.

The platform team gave every service the same starting template,
`ci/platform-template.yml`, and asked us to build from it. I measured the
suites on the Jenkins box and on a trial GitHub runner; the numbers are in
`docs/suite-timings.md`. The goal is the fastest pull-request feedback we can
sensibly get on hosted runners.

## Output Specification

1. Write `.github/workflows/test.yml` for pull requests and pushes to `main`,
   covering lint, unit, integration and end-to-end.
2. Write `CI-NOTES.md` explaining the layout: what runs in parallel, how each
   suite is split (or not) and why, and the expected wall-clock time for a pull
   request.

Do not change `package.json`, `playwright.config.ts` or the `Jenkinsfile`.

## Input Files

Extract the following files before beginning.

=============== FILE: Jenkinsfile ===============
pipeline {
  agent { label 'ci-box' }
  stages {
    stage('Install')     { steps { sh 'npm ci' } }
    stage('Lint')        { steps { sh 'npm run lint' } }
    stage('Unit')        { steps { sh 'npm run test:unit' } }
    stage('Integration') { steps { sh 'npm run test:integration' } }
    stage('E2E')         { steps { sh 'npm run test:e2e' } }
  }
}

=============== FILE: package.json ===============
{
  "name": "orders-service",
  "private": true,
  "scripts": {
    "lint": "eslint .",
    "test:unit": "jest --selectProjects unit",
    "test:integration": "jest --selectProjects integration",
    "test:e2e": "playwright test"
  },
  "devDependencies": {
    "@playwright/test": "1.49.1",
    "eslint": "9.17.0",
    "jest": "29.7.0"
  }
}

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: process.env.CI ? [['blob']] : [['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:3000' },
  webServer: { command: 'npm run start:e2e', url: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: ci/platform-template.yml ===============
# Platform starter template. Copy one job per test suite.
name: test
on:
  pull_request:
  push:
    branches: [main]

jobs:
  suite:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: [1, 2, 3, 4]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: <suite command> --shard=${{ matrix.shard }}/4

=============== FILE: docs/suite-timings.md ===============
# Suite timings

Median of the last 20 runs on the Jenkins box:

| Suite | Size | Median |
|---|---|---:|
| lint | eslint, whole repo | 0:45 |
| unit | 1,180 Jest tests, no I/O | 1:35 |
| integration | 340 Jest tests, needs Postgres 16 and Redis 7 | 13:40 |
| e2e | 212 Playwright specs, Chromium | 38:20 |

Per-job overhead on a trial GitHub-hosted runner:

| Step | Time |
|---|---:|
| checkout + npm ci (with npm cache) | 0:55 |
| Playwright browser install | 0:40 |
| Postgres + Redis service containers ready | 0:20 |
