# Extension suite pinned to one worker, and the install test is skipped

## Problem Description

Our extension e2e suite takes 22 minutes on CI because `playwright.config.ts`
forces `workers: 1`. With more workers, runs die at launch with:

```
browserType.launchPersistentContext: Failed to create a ProcessSingleton for your profile directory
```

Every test launches against `tests/.pw-profile`. That directory was introduced on
purpose: the extension opens a welcome tab from `runtime.onInstalled` on first
install, and someone got tired of it appearing in every test. Since then:

- `welcome.spec.ts` is skipped because it only ever passed on a fresh clone;
- the counter test failed when it ran after the popup test, so someone added an
  automatic fixture that clears `chrome.storage.local` before each test. It
  still fails on CI now and then.

We want 4 workers on CI and the welcome test switched back on.

## Output Specification

Update `tests/fixtures.ts`, `playwright.config.ts` and the specs as needed. Every
spec, including `welcome.spec.ts`, must be enabled and must pass regardless of
test order, worker count, and whatever earlier runs left behind.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  // Chrome refuses to share tests/.pw-profile between two browsers.
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
});

=============== FILE: tests/fixtures.ts ===============
import { test as base, chromium, type BrowserContext } from '@playwright/test';
import path from 'node:path';

const pathToExtension = path.resolve(__dirname, '../extension');
// Reused between runs so the welcome tab only opens once.
const userDataDir = path.resolve(__dirname, '.pw-profile');

export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
  clearStorage: void;
}>({
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext(userDataDir, {
      channel: 'chromium',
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
  // Counters leaked between tests through the shared profile.
  clearStorage: [
    async ({ context }, use) => {
      let [sw] = context.serviceWorkers();
      if (!sw) sw = await context.waitForEvent('serviceworker');
      await sw.evaluate(() => chrome.storage.local.clear());
      await use();
    },
    { auto: true },
  ],
});

export const expect = test.expect;

=============== FILE: tests/welcome.spec.ts ===============
import { test, expect } from './fixtures';

// Only passes on a clean profile.
test.skip('opens the welcome page on first install', async ({ context, extensionId }) => {
  const welcome = await context.waitForEvent('page');
  expect(welcome.url()).toBe(`chrome-extension://${extensionId}/welcome.html`);
});

=============== FILE: tests/counter.spec.ts ===============
import { test, expect } from './fixtures';

test('popup counter starts at zero and increments', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByTestId('saved-count')).toHaveText('0');
  await page.getByRole('button', { name: 'Save this page' }).click();
  await expect(page.getByTestId('saved-count')).toHaveText('1');
});

=============== FILE: tests/popup.spec.ts ===============
import { test, expect } from './fixtures';

test('saving twice shows two saves', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.getByRole('button', { name: 'Save this page' }).click();
  await page.getByRole('button', { name: 'Save this page' }).click();
  await expect(page.getByTestId('saved-count')).toHaveText('2');
});

=============== FILE: extension/background.js ===============
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'save') return;
  chrome.storage.sync.get({ savedCount: 0 }).then(({ savedCount }) =>
    chrome.storage.sync.set({ savedCount: savedCount + 1 }).then(() => sendResponse(savedCount + 1)),
  );
  return true;
});

=============== FILE: .gitignore ===============
node_modules/
test-results/
playwright-report/
tests/.pw-profile/
