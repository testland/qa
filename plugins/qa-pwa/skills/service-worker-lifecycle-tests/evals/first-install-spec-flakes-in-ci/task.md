# Service worker first-install spec fails about one CI run in six

## Problem Description

`tests/sw-lifecycle.spec.mjs` checks that a first visit installs our service
worker, activates it, and leaves the page controlled. It fails roughly one
CI run in six, and now and then on a laptop, with a different error each time
(`ci-failures.txt` has the last four). The CI runners are slower and noisier
than our laptops, and the worker precaches a few files during install.

People have started re-running the job until it goes green. I want the spec
to be deterministic without weakening what it proves.

## Output Specification

- Rewrite `tests/sw-lifecycle.spec.mjs` so it no longer flakes and still
  proves the first-install lifecycle and that the page ends up controlled.
- No retries and no longer timeouts. Don't change `public/sw.js` or
  `public/index.html`.
- In your answer, explain what caused each failure in `ci-failures.txt`.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.mjs ===============
export default {
  testDir: 'tests',
  use: { baseURL: 'http://localhost:4173', browserName: 'chromium' },
  webServer: { command: 'node tests/server.mjs', port: 4173 },
};

=============== FILE: tests/server.mjs ===============
import http from 'node:http';
import { readFile } from 'node:fs/promises';

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };

http.createServer(async (req, res) => {
  const path = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  try {
    const body = await readFile(`public${path}`);
    res.setHeader('Content-Type', types[path.split('.').pop()] ?? 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
}).listen(4173);

=============== FILE: public/index.html ===============
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Tide tables</title><link rel="stylesheet" href="/app.css"></head>
<body>
  <h1>Tide tables</h1>
  <script src="/app.js"></script>
  <script>
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
  </script>
</body>
</html>

=============== FILE: public/sw.js ===============
const CACHE = 'tides-v7';
const PRECACHE = ['/', '/app.js', '/app.css', '/stations.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(caches.match(event.request).then((hit) => hit ?? fetch(event.request)));
});

=============== FILE: public/app.js ===============
document.title = 'Tide tables';

=============== FILE: public/app.css ===============
body { font-family: system-ui, sans-serif; }

=============== FILE: public/stations.json ===============
[{ "id": "harbour-mouth", "name": "Harbour Mouth" }, { "id": "north-quay", "name": "North Quay" }]

=============== FILE: tests/sw-lifecycle.spec.mjs ===============
import { test, expect } from '@playwright/test';

test('first visit installs and activates the worker', async ({ page }) => {
  await page.goto('/');
  const states = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('/sw.js');
    const worker = reg.installing;
    const seen = [worker.state];
    worker.addEventListener('statechange', () => seen.push(worker.state));
    await new Promise((r) => setTimeout(r, 1500));
    return seen;
  });
  expect(states).toEqual(['installing', 'installed', 'activating', 'activated']);
});

test('worker controls the page after the first visit', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(1000);
  const state = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg.active) return reg.active.state;
    if (reg.waiting) return 'waiting';
    return 'installing';
  });
  expect(state).toBe('activated');
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
});

=============== FILE: ci-failures.txt ===============
run 4812  sw-lifecycle.spec.mjs:8   TypeError: Cannot read properties of null (reading 'state')
run 4830  sw-lifecycle.spec.mjs:13  Expected: ["installing", "installed", "activating", "activated"]
                                    Received: ["installing", "installed", "activating"]
run 4851  sw-lifecycle.spec.mjs:25  Expected: "activated"
                                    Received: "installing"
run 4866  sw-lifecycle.spec.mjs:21  TypeError: Cannot read properties of undefined (reading 'active')
