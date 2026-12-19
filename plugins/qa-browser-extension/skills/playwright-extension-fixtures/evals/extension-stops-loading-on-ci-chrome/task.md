# Extension e2e suite dead on CI since the runner's Chrome updated

## Problem Description

Our Playwright suite for the Shelfmark extension (MV3) gets its browser from
`tests/fixtures.ts`. Since the CI runner image picked up a newer Google Chrome
last week, every test fails inside the `extensionId` fixture:

```
Error: browserContext.waitForEvent: Timeout 30000ms exceeded while waiting for event "serviceworker"
```

Two developers still on an older Chrome see everything pass locally. A third who
updated Chrome yesterday gets the same timeout. Nothing in the extension changed;
loading `extension/` by hand through the extensions page still works.

While you're in there: CI runs under `xvfb-run` only because the fixture is
headed. We'd like CI to run headless and drop xvfb.

## Output Specification

- Fix `tests/fixtures.ts`, `playwright.config.ts` if needed, and
  `.github/workflows/e2e.yml` so the extension loads on CI and on every
  developer machine regardless of which Chrome they have installed, headless on
  CI.
- The existing specs must keep working unchanged.
- Explain the cause in ANSWER.md.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shelfmark",
  "version": "3.1.0",
  "private": true,
  "scripts": {
    "test:e2e": "playwright test"
  },
  "devDependencies": {
    "@playwright/test": "1.57.0",
    "@types/node": "22.10.2"
  }
}

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['html', { open: 'never' }]],
});

=============== FILE: tests/fixtures.ts ===============
import { test as base, chromium, type BrowserContext } from '@playwright/test';
import path from 'node:path';

const pathToExtension = path.resolve(__dirname, '../extension');

export const test = base.extend<{ context: BrowserContext; extensionId: string }>({
  context: async ({}, use) => {
    // Extensions need a real, headed Chrome.
    const context = await chromium.launchPersistentContext('', {
      channel: 'chrome',
      headless: false,
      args: [
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
      ],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    let [serviceWorker] = context.serviceWorkers();
    if (!serviceWorker) serviceWorker = await context.waitForEvent('serviceworker');
    await use(serviceWorker.url().split('/')[2]);
  },
});

export const expect = test.expect;

=============== FILE: tests/popup.spec.ts ===============
import { test, expect } from './fixtures';

test('popup shows the empty state on a fresh profile', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByRole('heading', { name: 'Shelfmark' })).toBeVisible();
  await expect(page.getByTestId('empty-state')).toHaveText('No bookmarks yet');
});

test('saving from the popup adds a row', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.getByLabel('URL').fill('https://example.com/article');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
});

=============== FILE: extension/manifest.json ===============
{
  "manifest_version": 3,
  "name": "Shelfmark",
  "version": "3.1.0",
  "background": { "service_worker": "background.js" },
  "action": { "default_popup": "popup.html" },
  "permissions": ["storage"]
}

=============== FILE: .github/workflows/e2e.yml ===============
name: extension-e2e
on: [pull_request]

jobs:
  e2e:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps chrome
      - run: xvfb-run --auto-servernum npx playwright test
      - if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
