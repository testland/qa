# Hotfix upgrade test times out every time

## Problem Description

We need a test proving that a hotfix reaches someone who already has the app
open: their tab ends up on the new service worker and the old version's
caches are gone. Our worker calls `skipWaiting()` and `clients.claim()`, so
this should happen without the user doing anything.

`tests/sw-upgrade.spec.mjs` is my attempt. It has never passed: it times out
on the `expect.poll` at the end. I serve a changed `sw.js` from a route, call
`update()`, and wait for the controller to change.

CI runs every spec fully parallel on Chromium with two workers. You can't run
Playwright here.

## Output Specification

- Make `tests/sw-upgrade.spec.mjs` a working upgrade test. You may change
  anything under `tests/` and `playwright.config.mjs`, but not `public/`.
- The other specs must keep passing when everything runs together in CI.
- In your answer, explain why the current test can never pass.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.mjs ===============
export default {
  testDir: 'tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  use: { baseURL: 'http://localhost:4173', browserName: 'chromium' },
  webServer: { command: 'node tests/server.mjs', port: 4173 },
};

=============== FILE: tests/server.mjs ===============
import http from 'node:http';
import { readFile } from 'node:fs/promises';

http.createServer(async (req, res) => {
  const path = req.url === '/' ? '/index.html' : req.url;
  try {
    const body = await readFile(`public${path}`);
    res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'text/html');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
}).listen(4173);

=============== FILE: public/index.html ===============
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Moorings</title></head>
<body>
  <h1>Moorings</h1>
  <script>navigator.serviceWorker.register('/sw.js');</script>
</body>
</html>

=============== FILE: public/sw.js ===============
const VERSION = '41';
const CACHE = `app-v${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'version') event.ports[0].postMessage(VERSION);
});

self.addEventListener('fetch', (event) => {
  event.respondWith(caches.match(event.request).then((hit) => hit ?? fetch(event.request)));
});

=============== FILE: tests/sw-install.spec.mjs ===============
import { test, expect } from '@playwright/test';

test('first visit precaches the shell under the current version', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual(['app-v41']);
});

=============== FILE: tests/sw-upgrade.spec.mjs ===============
import { test, expect } from '@playwright/test';

test('a hotfix reaches a tab that is already open', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const before = await page.evaluate(() => navigator.serviceWorker.controller.scriptURL);

  // Ship the hotfix: serve a changed worker from now on.
  await context.route('**/sw.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace("VERSION = '41'", "VERSION = '42'");
    await route.fulfill({ response, body });
  });
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());

  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller.scriptURL))
    .not.toBe(before);
});
