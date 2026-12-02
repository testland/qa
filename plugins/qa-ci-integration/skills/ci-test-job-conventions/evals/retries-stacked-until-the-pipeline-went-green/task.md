# Green pipelines stopped meaning anything after we stacked retries

## Problem Description

Our GitLab pipeline retries at two levels: the jobs themselves, and Playwright
inside the e2e job. Both were turned up last spring when the pipeline was red
most mornings, and it has been green ever since.

On 21 November a voucher rounding bug reached production. The test that covers
it had been failing on its first attempt on main since 30 October and passing
on a retry, so every pipeline was green. `ci/last-30-pipelines.md` is what I
pulled together from the last month of main pipelines. The voucher bug is fixed
and that test has been stable since the fix.

I want a retry setup we can trust: green has to mean the tests passed. At the
same time, our autoscaled runners do still get evicted or lose connection a few
times a week, and those must not turn merge requests red.

## Output Specification

1. Change `.gitlab-ci.yml` and `playwright.config.ts`.
2. Write `CI-RETRIES.md` for the team: what is retried where and why, what
   happens now when a test only passes on a second attempt, and what happens
   to the tests listed as flaky in the pipeline summary.

The spec files are not included here; if your approach needs a change inside a
spec, describe it in `CI-RETRIES.md`.

## Input Files

Extract the following files before beginning.

=============== FILE: .gitlab-ci.yml ===============
stages: [lint, test]

default:
  image: mcr.microsoft.com/playwright:v1.49.1-noble

lint:
  stage: lint
  script:
    - npm ci
    - npm run lint

unit:
  stage: test
  script:
    - npm ci
    - npm run test:unit
  retry: 2

e2e:
  stage: test
  script:
    - npm ci
    - npx playwright test
  retry: 2
  artifacts:
    when: always
    paths:
      - playwright-report/
    expire_in: 14 days

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  retries: process.env.CI ? 3 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'npm run start:test', url: 'http://localhost:3000' },
});

=============== FILE: ci/last-30-pipelines.md ===============
# main pipelines, 2026-11-03 to 2026-11-28 (30 pipelines)

## Job-level retries

e2e needed a job retry in 11 of 30 pipelines:
- 6 after "ERROR: Job failed (system failure)" - pod evicted or runner lost
  connection before the tests started or mid-run
- 5 after "ERROR: Job failed: exit code 1" - test failures; all 5 green on
  the retried job

unit needed a job retry in 3 of 30 pipelines, all after "exit code 1"; all 3
green on the retried job.

## Tests Playwright reported as flaky (failed, then passed on a retry)

| Test | Pipelines |
|---|---:|
| checkout > applies a voucher to the basket | 9 (until the 22 Nov fix) |
| search > suggestions appear while typing | 4 |
| account > avatar upload shows a preview | 2 |
