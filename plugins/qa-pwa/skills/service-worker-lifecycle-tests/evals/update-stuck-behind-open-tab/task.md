# Pin what users get after a deploy: the update test fails with "still 1"

## Problem Description

Support ticket: after we deploy, some users keep running the old version for
days. People who click the "A new version is available" banner get the new
one. Our service worker deliberately doesn't skip waiting on its own, because
the editor holds unsaved drafts.

I started `tests/sw-update.spec.mjs` to pin this, but it fails on the last
line: the version is still 1 after the reload. My guess was that the update
check reads a cached `sw.js`, but the server already sends `no-store`.

I need the spec to pin what really happens after a deploy to three kinds of
user: someone who keeps their tab open, someone who clicks the banner, and
someone who ignores the banner. The test server can switch the deployed worker
version (`POST /__test/sw-version/<n>`), and `swVersion(page)` asks the
controlling worker which version it is. CI runs Playwright on Chromium with
one worker. You can't run Playwright here.

## Output Specification

- Rewrite `tests/sw-update.spec.mjs` to pin the three paths. Change
  `tests/helpers.mjs` if you need to.
- The update behaviour itself is intended: don't change `public/sw.js` or
  `public/app.js` to make a test pass.
- In your answer, explain why my test fails.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.mjs ===============
export default {
  testDir: 'tests',
  workers: 1,
  use: { baseURL: 'http://localhost:4173', browserName: 'chromium' },
  webServer: { command: 'node tests/server.mjs', port: 4173 },
};

=============== FILE: tests/server.mjs ===============
import http from 'node:http';
import { readFile } from 'node:fs/promises';

let version = 1;

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url.startsWith('/__test/sw-version/')) {
    version = Number(req.url.split('/').pop());
    return res.end(String(version));
  }
  if (req.url === '/sw.js') {
    const src = await readFile('public/sw.js', 'utf8');
    res.setHeader('Content-Type', 'text/javascript');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(src.replace('__SW_VERSION__', String(version)));
  }
  const file = req.url === '/app.js' ? 'public/app.js' : 'public/index.html';
  res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : 'text/html');
  res.end(await readFile(file));
}).listen(4173);

=============== FILE: public/index.html ===============
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Drafts</title></head>
<body>
  <div data-testid="update-banner" hidden>
    A new version is available. <button>Reload</button>
  </div>
  <textarea aria-label="Draft"></textarea>
  <script src="/app.js"></script>
</body>
</html>

=============== FILE: public/app.js ===============
const banner = document.querySelector('[data-testid="update-banner"]');
const hadController = Boolean(navigator.serviceWorker.controller);

function offer(worker) {
  banner.hidden = false;
  banner.querySelector('button').onclick = () => worker.postMessage({ type: 'SKIP_WAITING' });
}

navigator.serviceWorker.register('/sw.js').then((reg) => {
  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const worker = reg.installing;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
    });
  });
});

navigator.serviceWorker.addEventListener('controllerchange', () => {
  if (hadController) location.reload();
});

=============== FILE: public/sw.js ===============
const VERSION = __SW_VERSION__;
const CACHE = `drafts-v${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/app.js'])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'version') event.ports[0].postMessage(VERSION);
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

=============== FILE: tests/helpers.mjs ===============
export const deploy = (request, v) => request.post(`/__test/sw-version/${v}`);

export const swVersion = (page) =>
  page.evaluate(() => new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => resolve(e.data);
    navigator.serviceWorker.controller.postMessage('version', [channel.port2]);
  }));

=============== FILE: tests/sw-update.spec.mjs ===============
import { test, expect } from '@playwright/test';
import { deploy, swVersion } from './helpers.mjs';

test.beforeEach(async ({ request }) => { await deploy(request, 1); });

test('users get the new version after a deploy', async ({ page, request }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  expect(await swVersion(page)).toBe(1);

  await deploy(request, 2);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await page.reload();

  expect(await swVersion(page)).toBe(2); // fails: still 1
});
