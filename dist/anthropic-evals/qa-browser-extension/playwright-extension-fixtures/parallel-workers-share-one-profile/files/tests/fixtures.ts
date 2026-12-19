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
