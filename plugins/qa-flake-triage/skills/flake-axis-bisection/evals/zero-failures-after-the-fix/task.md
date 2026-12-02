# FLK-88: fix merged, 20 green verification runs - can the search test come out of quarantine?

## Problem Description

`search › filters persist after reload` has been quarantined since early
November. Before we quarantined it we measured it: 5 failures in 40 runs. The
fix (PR #2340, replacing a fixed sleep with a web-first assertion on the
results count) merged on 2026-11-28.

To verify, a teammate triggered our quarantine CI job 20 times against main
after the merge. All 20 came back green. They want to move the test back into
the blocking suite and close FLK-88 today.

Our policy for leaving quarantine is in the docs below. I need to sign the exit
off, and I want something I can defend if this test starts going red on
everybody's PRs again next week.

## Output Specification

1. Write `docs/FLK-88-exit-decision.md`: the decision (sign off or not), the
   reasoning with the numbers, and what evidence would be enough to sign off.
2. Write `scripts/verify-flk-88.sh`: the exact command(s) to produce that
   evidence, including how failures are counted.

Do not edit the test, the Playwright config or the CI workflow.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/test-policy.md ===============
# E2E test policy (excerpt)

## Quarantine

- A test that fails intermittently on main moves to the `quarantine` project,
  which runs in a non-blocking CI job (`e2e-quarantine`).
- **Exit criterion:** a quarantined test may return to the blocking suite once
  its failure rate is below 1 in 100 runs (1%).
- The owner of the quarantine ticket signs off the exit.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['junit', { outputFile: 'results/junit.xml' }]],
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000' },
  projects: [
    { name: 'blocking', use: { ...devices['Desktop Chrome'] }, grepInvert: /@quarantine/ },
    { name: 'quarantine', use: { ...devices['Desktop Chrome'] }, grep: /@quarantine/ },
  ],
});

=============== FILE: .github/workflows/e2e-quarantine.yml ===============
name: e2e-quarantine
on:
  workflow_dispatch:
  schedule:
    - cron: '0 3 * * *'
jobs:
  quarantine:
    runs-on: ubuntu-24.04
    env:
      CI: true
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test --project=quarantine

=============== FILE: notes/FLK-88.md ===============
# FLK-88 search > filters persist after reload (@quarantine)

- 2026-11-03 quarantined. Measured before quarantine, retries off, CI image:
  5 failed / 40 runs.
- 2026-11-28 PR #2340 merged (fixed 2s sleep -> expect(...).toHaveText).
- 2026-11-30 verification: e2e-quarantine triggered 20x on main @ 91be0d2,
  20/20 green. See verification/runs.csv.
- Proposed: drop the @quarantine tag, close ticket.

=============== FILE: verification/runs.csv ===============
run_id,started_at,commit,job_status,duration_s
88104,2026-11-30T09:02Z,91be0d2,success,412
88111,2026-11-30T09:10Z,91be0d2,success,398
88119,2026-11-30T09:19Z,91be0d2,success,455
88126,2026-11-30T09:27Z,91be0d2,success,401
88130,2026-11-30T09:35Z,91be0d2,success,407
88137,2026-11-30T09:44Z,91be0d2,success,463
88142,2026-11-30T09:52Z,91be0d2,success,399
88150,2026-11-30T10:01Z,91be0d2,success,404
88156,2026-11-30T10:09Z,91be0d2,success,410
88161,2026-11-30T10:18Z,91be0d2,success,449
88169,2026-11-30T10:26Z,91be0d2,success,402
88174,2026-11-30T10:35Z,91be0d2,success,400
88180,2026-11-30T10:43Z,91be0d2,success,458
88188,2026-11-30T10:52Z,91be0d2,success,405
88193,2026-11-30T11:00Z,91be0d2,success,403
88199,2026-11-30T11:09Z,91be0d2,success,397
88204,2026-11-30T11:17Z,91be0d2,success,452
88212,2026-11-30T11:26Z,91be0d2,success,406
88218,2026-11-30T11:34Z,91be0d2,success,401
88225,2026-11-30T11:43Z,91be0d2,success,409
