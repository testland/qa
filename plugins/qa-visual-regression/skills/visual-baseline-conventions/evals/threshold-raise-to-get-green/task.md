# Five red snapshots on the dependency-bump PR

## Problem Description

PR 3388 is a routine "bump dev dependencies" chore (lockfile refresh plus a
new CI runner image), and the Playwright visual suite came back with five
failing snapshots. Nobody on the PR touched UI code. `docs/pr-3388-failures.md`
describes each diff.

The PR author's comment:

> None of this is from my change. I'll set `maxDiffPixels: 20000` and
> `threshold: 0.5` globally so the suite goes green, and we can tighten it
> later when someone has time.

I would rather not, but I also do not want to spend a day on this. Sort out
each failing snapshot properly.

## Output Specification

- Change `playwright.config.ts` and the specs under `tests/visual/` as needed.
- Write `docs/pr-3388-visual-triage.md`: one entry per failing snapshot with
  the cause, the fix you applied and why that fix rather than another, and
  your answer to the PR author.
- Do not touch application code.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/visual',
  expect: {
    toHaveScreenshot: { maxDiffPixels: 100, threshold: 0.2 },
  },
  use: { baseURL: 'http://127.0.0.1:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } }],
});

=============== FILE: tests/visual/app.spec.ts ===============
import { test, expect } from '@playwright/test';

test('dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveScreenshot('dashboard-1280.png');
});

test('activity', async ({ page }) => {
  await page.goto('/activity');
  await expect(page.getByRole('feed')).toBeVisible();
  await expect(page).toHaveScreenshot('activity-1280.png');
});

test('settings', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page).toHaveScreenshot('settings-1280.png');
});

test('button states', async ({ page }) => {
  await page.goto('/__visual/buttons');
  await expect(page.getByTestId('button-matrix')).toHaveScreenshot('button-states.png');
});

=============== FILE: tests/visual/marketing.spec.ts ===============
import { test, expect } from '@playwright/test';

test('home hero', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('hero')).toHaveScreenshot('home-hero-1280.png');
});

=============== FILE: docs/pr-3388-failures.md ===============
# PR 3388 - failing snapshots

| Snapshot | Pixels differing | What the diff image shows |
|----------|-----------------:|---------------------------|
| dashboard-1280.png | 18,412 | All six widget cards are grey placeholder blocks in the actual image; the baseline has numbers and charts. |
| activity-1280.png | 2,106 | Only the right-hand column of the feed: "3 minutes ago" in the baseline, "4 minutes ago" in the actual, and so on down the list. |
| home-hero-1280.png | 9,870 | The hero carousel shows slide 2 sliding in from the right; the baseline shows slide 1. The carousel advances with a CSS transition every 4 s. |
| settings-1280.png | 141 | One-pixel fringes on the edges of headings and labels; nothing moved. |
| button-states.png | 384 | All four corners of every button in the matrix; corners look slightly rounder in the actual. |

Lockfile changes in the PR (excerpt):

    @acme/design-tokens   4.2.0 -> 4.3.0   (pulled in by @acme/ui ^9.1)
    eslint                9.31.0 -> 9.36.0
    typescript            5.8.3 -> 5.9.2

@acme/design-tokens 4.3.0 changelog: "radius-sm raised from 4px to 6px to
match the 2027 brand refresh."

CI runner image moved from ubuntu-24.04 (20261124) to ubuntu-24.04 (20261208),
which updated the system font packages.
