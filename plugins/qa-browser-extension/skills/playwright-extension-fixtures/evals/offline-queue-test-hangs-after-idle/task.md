# Offline-queue test hangs after the service worker goes idle

## Problem Description

Shelfmark queues bookmark saves in `chrome.storage.local` while offline and
flushes them later. `tests/offline-queue.spec.ts` has two tests that drive the
MV3 service worker directly from Playwright.

The first checks that the queue survives the worker being suspended: it lets the
worker sit idle past Chrome's 30-second limit, then reads the queue back through
the worker. That test now never finishes. It sits on the line that waits for the
restarted worker until the 90-second test timeout.

The second polls the toolbar badge through the worker for up to 40 seconds,
because the badge is refreshed by a 30-second alarm. A few times a week it fails
with:

```
Error: worker.evaluate: Service worker restarted
```

A teammate suggested adding a 20-second `chrome.runtime.getPlatformInfo()`
heartbeat to `extension/background.js` so the worker never suspends while tests
run.

## Output Specification

- Fix `tests/offline-queue.spec.ts` (and `tests/fixtures.ts` or a new helper if
  you need one) so both tests are reliable and still test what their names say.
- Change `extension/background.js` only if you can justify it in ANSWER.md.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  retries: 0,
});

=============== FILE: tests/fixtures.ts ===============
import { test as base, chromium, type BrowserContext } from '@playwright/test';
import path from 'node:path';

const pathToExtension = path.resolve(__dirname, '../extension');

export const test = base.extend<{ context: BrowserContext; extensionId: string }>({
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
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
});

export const expect = test.expect;

=============== FILE: tests/offline-queue.spec.ts ===============
import { test, expect } from './fixtures';

test('queued saves survive the worker being suspended', async ({ context }) => {
  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');

  await sw.evaluate(() =>
    chrome.storage.local.set({ queue: [{ url: 'https://example.com/a', title: 'A' }] }),
  );

  // Let Chrome suspend the idle worker (~30 s).
  await new Promise((r) => setTimeout(r, 35_000));

  // Pick up the restarted worker.
  sw = await context.waitForEvent('serviceworker');
  const { queue } = await sw.evaluate(() => chrome.storage.local.get('queue'));
  expect(queue).toEqual([{ url: 'https://example.com/a', title: 'A' }]);
});

test('badge shows the queue length while offline', async ({ context }) => {
  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');

  await sw.evaluate(() => (globalThis as any).enqueue({ url: 'https://example.com/b', title: 'B' }));

  let text = '';
  const deadline = Date.now() + 40_000;
  while (Date.now() < deadline) {
    text = await sw.evaluate(() => chrome.action.getBadgeText({}));
    if (text === '1') break;
    await new Promise((r) => setTimeout(r, 2_000));
  }
  expect(text).toBe('1');
});

=============== FILE: extension/background.js ===============
const BADGE_ALARM = 'badge-refresh';

async function readQueue() {
  const { queue = [] } = await chrome.storage.local.get('queue');
  return queue;
}

globalThis.enqueue = async (item) => {
  const queue = await readQueue();
  queue.push(item);
  await chrome.storage.local.set({ queue });
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(BADGE_ALARM, { periodInMinutes: 0.5 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== BADGE_ALARM) return;
  const queue = await readQueue();
  await chrome.action.setBadgeText({ text: queue.length ? String(queue.length) : '' });
});

=============== FILE: extension/manifest.json ===============
{
  "manifest_version": 3,
  "name": "Shelfmark",
  "version": "3.1.0",
  "background": { "service_worker": "background.js" },
  "action": { "default_popup": "popup.html" },
  "permissions": ["storage", "alarms"]
}
