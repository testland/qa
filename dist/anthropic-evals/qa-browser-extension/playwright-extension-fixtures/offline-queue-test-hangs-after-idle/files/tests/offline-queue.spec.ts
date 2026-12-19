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
