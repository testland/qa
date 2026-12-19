# "New version available" toast test has never passed

## Problem Description

`tests/update-toast.spec.ts` was added with the update toast three sprints ago.
It has never passed: it times out waiting for the toast to appear. The toast
itself is built on workbox-window in `src/update-toast.js`.

In review, someone suggested also listening for workbox-window's `installed`
event, "so the toast shows reliably in CI". Before anyone merges that, I want
to know whether the toast or the test is wrong. Then I want a spec that
actually covers the toast: it appears when it should, and clicking Refresh
puts the user on the new build.

`tests/preview-server.mjs` serves the built app and stamps a build id into
`/sw.js`. A test can switch the build id with `POST /__test/build/<id>`, and
the worker replies to a `GET_BUILD` message with its build id. CI runs
Playwright on Chromium with one worker. You can't run Playwright here.

## Output Specification

- Rewrite `tests/update-toast.spec.ts` so it covers the update toast
  properly.
- Change `src/update-toast.js` only if it is actually wrong. Say why either
  way, and say whether the `installed` suggestion should be merged.

## Input Files

Extract the following files before beginning.

=============== FILE: src/update-toast.js ===============
import { Workbox } from 'workbox-window';

export function registerWithUpdateToast({ toast, refreshButton }) {
  if (!('serviceWorker' in navigator)) return null;
  const wb = new Workbox('/sw.js');

  wb.addEventListener('waiting', () => {
    toast.hidden = false;
    refreshButton.onclick = () => {
      wb.addEventListener('controlling', () => window.location.reload());
      wb.messageSkipWaiting();
    };
  });

  wb.register();
  return wb;
}

=============== FILE: src/sw.js ===============
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';

const BUILD_ID = '__BUILD_ID__';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'GET_BUILD') event.ports[0].postMessage(BUILD_ID);
});

=============== FILE: src/main.js ===============
import { registerWithUpdateToast } from './update-toast.js';

registerWithUpdateToast({
  toast: document.querySelector('[data-testid="update-toast"]'),
  refreshButton: document.querySelector('[data-testid="update-toast"] button'),
});

=============== FILE: tests/preview-server.mjs ===============
import http from 'node:http';
import { readFile } from 'node:fs/promises';

let buildId = 'build-a';

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/__test/build/')) {
    buildId = req.url.split('/').pop();
    return res.end(buildId);
  }
  if (req.url === '/sw.js') {
    const src = await readFile('dist/sw.js', 'utf8');
    res.setHeader('Content-Type', 'text/javascript');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(src.replace('__BUILD_ID__', buildId));
  }
  const path = req.url === '/' ? '/index.html' : req.url;
  try {
    const body = await readFile(`dist${path}`);
    res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'text/html');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
}).listen(4173);

=============== FILE: tests/update-toast.spec.ts ===============
import { test, expect } from '@playwright/test';

test('update toast offers the new version', async ({ page }) => {
  await page.goto('/');
  const toast = page.getByTestId('update-toast');
  await expect(toast).toBeVisible({ timeout: 15_000 });
  await toast.getByRole('button', { name: 'Refresh' }).click();
  await page.waitForEvent('load');
  await expect(toast).toBeHidden();
});

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  use: { baseURL: 'http://localhost:4173', ...devices['Desktop Chrome'] },
  webServer: { command: 'npm run build && node tests/preview-server.mjs', port: 4173 },
});
