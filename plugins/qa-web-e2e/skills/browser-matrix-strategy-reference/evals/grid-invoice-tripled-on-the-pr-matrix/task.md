# Cloud grid invoice tripled after we widened the PR browser matrix

## Problem Description

In October we added five browser projects to the PR job after a Safari bug
reached production. Every project connects to our cloud grid vendor, and the
PR workflow runs every project on every push. The November invoice came in at
roughly three times September's, finance has asked us to get grid usage under
6,000 minutes a month, and developers are complaining that PR checks now take
over half an hour.

I do not want to swing back to "Chrome only" either; the Safari bug that
started this was real. Our analytics for November and the grid usage report
are in the repo.

Restructure what runs where and when so the bill and PR time come down without
losing the coverage that matters for our users.

## Output Specification

- Change `playwright.config.ts` and `.github/workflows/e2e.yml` (add other
  workflow files if you need them).
- Write `docs/browser-matrix.md` recording which browser/OS combinations are
  tested, on what cadence, where, and why.
- In your answer, estimate the monthly grid minutes after the change, using the
  numbers in `reports/grid-usage-2026-11.md`.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';
import { gridEndpoint } from './e2e/grid';

const grid = (caps: Record<string, string>) => ({ connectOptions: { wsEndpoint: gridEndpoint(caps) } });

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  projects: [
    { name: 'grid-chrome-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'chrome', os: 'Windows 11' }) } },
    { name: 'grid-chrome-prev-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'chrome', browserVersion: 'latest-1', os: 'Windows 11' }) } },
    { name: 'grid-edge-win', use: { ...devices['Desktop Edge'], ...grid({ browser: 'edge', os: 'Windows 11' }) } },
    { name: 'grid-firefox-win', use: { ...devices['Desktop Firefox'], ...grid({ browser: 'firefox', os: 'Windows 11' }) } },
    { name: 'grid-brave-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'brave', os: 'Windows 11' }) } },
    { name: 'grid-opera-win', use: { ...devices['Desktop Chrome'], ...grid({ browser: 'opera', os: 'Windows 11' }) } },
    { name: 'grid-safari-mac', use: { ...devices['Desktop Safari'], ...grid({ browser: 'safari', os: 'macOS 15' }) } },
    { name: 'grid-iphone-real', use: { ...devices['iPhone 15'], ...grid({ device: 'iPhone 15', os: 'iOS 18', realDevice: 'true' }) } },
    { name: 'grid-pixel-real', use: { ...devices['Pixel 7'], ...grid({ device: 'Pixel 8', os: 'Android 15', realDevice: 'true' }) } },
  ],
});

=============== FILE: e2e/grid.ts ===============
export function gridEndpoint(caps: Record<string, string>): string {
  const base = process.env.GRID_WS_URL ?? 'wss://grid.example-vendor.test/playwright';
  const all = { ...caps, user: process.env.GRID_USER ?? '', key: process.env.GRID_KEY ?? '', build: process.env.GRID_BUILD ?? 'local' };
  return `${base}?caps=${encodeURIComponent(JSON.stringify(all))}`;
}

=============== FILE: .github/workflows/e2e.yml ===============
name: e2e
on:
  pull_request:
jobs:
  e2e:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        project: [grid-chrome-win, grid-chrome-prev-win, grid-edge-win, grid-firefox-win,
                  grid-brave-win, grid-opera-win, grid-safari-mac, grid-iphone-real, grid-pixel-real]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npx playwright test --project=${{ matrix.project }}
        env:
          GRID_USER: ${{ secrets.GRID_USER }}
          GRID_KEY: ${{ secrets.GRID_KEY }}
          GRID_BUILD: pr-${{ github.event.pull_request.number }}

=============== FILE: analytics/sessions-2026-11.csv ===============
browser,os,share_pct
Chrome,Windows/macOS/Linux,51.6
Safari (iOS),iOS,17.5
Edge,Windows,8.1
Safari,macOS,7.9
Chrome (Android),Android,6.2
Firefox,Windows/macOS/Linux,4.4
Samsung Internet,Android,0.9
Brave,Windows/macOS,0.6
Opera,Windows,0.5
Other,any,2.3

=============== FILE: reports/grid-usage-2026-11.md ===============
# Grid usage, November 2026

- PR workflow runs: 620 (every push to a PR branch)
- Grid minutes per run, per project (median of the full suite):
  desktop projects 6 min each (7 projects), real-device projects 14 min each (2)
- Total: 620 x (7 x 6 + 2 x 14) = 43,400 minutes
- Plan includes 2,000 minutes; overage billed per minute
- Typical wall clock of the PR check: 31 min (queueing behind our 5 parallel sessions)
