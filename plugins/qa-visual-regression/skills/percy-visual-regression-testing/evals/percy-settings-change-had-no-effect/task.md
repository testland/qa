# Percy still renders two widths and the cookie banner after our settings change

## Problem Description

Two weeks ago we merged a PR that added `.percy.yml` to the storefront repo. It
was supposed to do three things for every Percy snapshot: add a 768 px tablet
render, hide the cookie consent banner, and hide the "updated N minutes ago"
labels that change on every run.

None of it happened. Yesterday's build (notes in `docs/percy-build-812.md`)
still has two renders per snapshot, the banner is in every one of them, and
four snapshots were flagged for the relative-time label again. The workflow,
the tests and the SDK version have not changed since before that PR.

From the PR thread, two suggestions so far:

> Percy must be caching the old settings on their side. Let's just pass
> `widths` and `percyCSS` in every `percySnapshot()` call and stop relying on
> the file.

> Or raise the diff sensitivity threshold in the project settings so the
> timestamp stops showing up.

I would like to know why the file is being ignored before we pick either.

## Output Specification

- Make the settings in `.percy.yml` take effect for local runs and CI alike,
  changing whichever files you need.
- Write `docs/percy-config.md`: the cause, the evidence for it in these files,
  what you changed, and your answer to both suggestions.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront-web",
  "version": "7.14.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start -p 3000",
    "test:e2e": "playwright test",
    "test:visual": "percy exec -- playwright test tests/visual"
  },
  "percy": {
    "version": 2,
    "snapshot": {
      "widths": [375, 1280],
      "min-height": 1024
    }
  },
  "dependencies": {
    "next": "15.5.4",
    "react": "19.1.1",
    "react-dom": "19.1.1"
  },
  "devDependencies": {
    "@percy/cli": "^1.31.0",
    "@percy/playwright": "^1.0.9",
    "@playwright/test": "^1.56.0"
  }
}

=============== FILE: .percy.yml ===============
version: 2
snapshot:
  widths: [375, 768, 1280]
  min-height: 1024
  percy-css: |
    #cookie-consent { display: none !important; }
    [data-testid="relative-time"] { visibility: hidden; }
discovery:
  network-idle-timeout: 250

=============== FILE: tests/visual/storefront.spec.ts ===============
import { test } from '@playwright/test';
import percySnapshot from '@percy/playwright';

const pages = [
  { path: '/', name: 'Home' },
  { path: '/c/running-shoes', name: 'Category - running shoes' },
  { path: '/p/trail-runner-4', name: 'Product - Trail Runner 4' },
  { path: '/cart', name: 'Cart - empty' },
];

for (const { path, name } of pages) {
  test(`visual: ${name}`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole('main').waitFor();
    await percySnapshot(page, name);
  });
}

=============== FILE: .github/workflows/visual.yml ===============
name: visual

on:
  pull_request:

jobs:
  percy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run build
      - name: Percy
        env:
          PERCY_TOKEN: ${{ secrets.PERCY_TOKEN }}
        run: |
          npm start &
          npx wait-on http://localhost:3000
          npm run test:visual

=============== FILE: docs/percy-build-812.md ===============
# Percy build #812 (yesterday, PR 2240)

- 4 snapshots, 8 renders: each at 375 and 1280. No 768 render on any snapshot.
- Cookie consent banner visible at the bottom of all 8 renders.
- Changes flagged on Home, Category, Product and Cart; in each the only
  highlighted area is an "updated 3 minutes ago" label.
- Build log tail:

      [percy] Percy has started!
      Running 4 tests using 2 workers
        4 passed (41.2s)
      [percy] Finalized build #812: https://percy.io/storefront/builds/812
      [percy] Done!

=============== FILE: docs/pr-2101-summary.md ===============
# PR 2101 - "Percy: tablet width, hide consent banner and relative times"

Merged two weeks ago. Files changed: `.percy.yml` (new).
Description: "Adds a project Percy config so we stop getting noise from the
banner and the timestamps, and adds a tablet render."
