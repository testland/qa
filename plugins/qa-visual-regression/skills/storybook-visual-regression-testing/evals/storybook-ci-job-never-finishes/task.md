# Storybook visual job: flaky start, and green runs never finish

## Problem Description

The design-system repo runs its per-story screenshot checks in CI against a
static Storybook build. The job has two problems and people have stopped
trusting it:

1. About one run in five, the first handful of stories fail with
   "connection refused", then the rest pass.
2. When all stories pass, the job does not end. It sits there until GitHub
   kills it at six hours, and the PR shows a cancelled check.

`docs/ci-runs.md` has excerpts from three recent runs. The screenshot
comparison itself (`.storybook/test-runner.ts`) is fine and the team wants it
left alone.

## Output Specification

- Fix `.github/workflows/storybook-visual.yml` (and `package.json` scripts if
  you move the command there) so the job waits for the server before testing,
  ends when the tests end, and reports the tests' result: green when every
  story passes, red when any fails.
- Do not change `.storybook/test-runner.ts`.
- Write `docs/storybook-ci.md`: the cause of each symptom and how your change
  addresses it.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "@acme-ui/design-system",
  "version": "12.4.0",
  "private": true,
  "scripts": {
    "storybook": "storybook dev -p 6006",
    "build-storybook": "storybook build",
    "test-storybook": "test-storybook"
  },
  "devDependencies": {
    "@storybook/react-vite": "^8.6.14",
    "@storybook/test-runner": "^0.19.1",
    "concurrently": "^9.2.0",
    "http-server": "^14.1.1",
    "jest-image-snapshot": "^6.5.1",
    "storybook": "^8.6.14",
    "wait-on": "^8.0.3"
  }
}

=============== FILE: .github/workflows/storybook-visual.yml ===============
name: storybook-visual

on:
  pull_request:

jobs:
  stories:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run build-storybook -- --quiet
      - name: Serve and test
        run: >
          npx concurrently -n "SB,TEST"
          "npx http-server storybook-static --port 6006 --silent"
          "npm run test-storybook"
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: image-diffs
          path: __snapshots__/__diff_output__/
          retention-days: 14

=============== FILE: .storybook/test-runner.ts ===============
import { TestRunnerConfig, waitForPageReady } from '@storybook/test-runner';
import { toMatchImageSnapshot } from 'jest-image-snapshot';

const customSnapshotsDir = `${process.cwd()}/__snapshots__`;

const config: TestRunnerConfig = {
  setup() {
    expect.extend({ toMatchImageSnapshot });
  },
  async postVisit(page, context) {
    await waitForPageReady(page);
    const image = await page.screenshot();
    expect(image).toMatchImageSnapshot({
      customSnapshotsDir,
      customSnapshotIdentifier: context.id,
    });
  },
};
export default config;

=============== FILE: docs/ci-runs.md ===============
# storybook-visual: three recent runs

## Run 8812 (PR 1544)

    [TEST] FAIL browser: chromium src/components/Avatar/Avatar.stories.tsx
    [TEST]   ● Avatar › Default › smoke-test
    [TEST]     page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:6006/iframe.html?viewMode=story&id=avatar--default
    ...
    [TEST] Test Suites: 3 failed, 61 passed, 64 total
    [TEST] Tests:       7 failed, 207 passed, 214 total
    [TEST] npm run test-storybook exited with code 1
    Error: The operation was canceled.
    The job running on runner GitHub Actions 31 has exceeded the maximum execution time of 360 minutes.

## Run 8820 (PR 1549)

    [TEST] Test Suites: 64 passed, 64 total
    [TEST] Tests:       214 passed, 214 total
    [TEST] npm run test-storybook exited with code 0
    Error: The operation was canceled.
    The job running on runner GitHub Actions 12 has exceeded the maximum execution time of 360 minutes.

## Run 8827 (PR 1551)

    [TEST] Test Suites: 1 failed, 63 passed, 64 total
    [TEST] Tests:       1 failed, 213 passed, 214 total
    [TEST]   ● Button › Destructive › smoke-test
    [TEST]     Expected image to match or be a close match to snapshot but was 2.31% different
    [TEST] npm run test-storybook exited with code 1
    Error: The operation was canceled.
    The job running on runner GitHub Actions 7 has exceeded the maximum execution time of 360 minutes.
