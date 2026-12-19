# Offline spec for the feed page before offline mode launches

## Problem Description

Offline mode for the feed page goes to all users next week. The feed is meant
to behave like this: paint the copy we saved last time straight away, then
swap in the fresh list when the network answers. With no connection it shows
the saved copy and an offline banner. Today `tests/feed.spec.ts` only checks
the online case.

`tests/server.mjs` lets a test set what `/api/feed` returns and how long it
takes to answer (`POST /__test/feed`). CI runs Playwright on Chromium with one
worker. You can't run Playwright here.

## Output Specification

- Write `tests/feed-offline.spec.ts` covering how the feed page behaves
  around losing and regaining the connection.
- If reading the code or your tests shows the app is wrong, fix it in
  `public/feed.js` and explain in your answer.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  use: { baseURL: 'http://localhost:4173', ...devices['Desktop Chrome'] },
  webServer: { command: 'node tests/server.mjs', port: 4173 },
});

=============== FILE: tests/server.mjs ===============
import http from 'node:http';
import { readFile } from 'node:fs/promises';

let feed = { items: [{ id: 'a1', title: 'Ferry timetable changes' }], delayMs: 0 };
const files = { '/feed': 'public/feed.html', '/feed.js': 'public/feed.js', '/sw.js': 'public/sw.js' };

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/__test/feed') {
    let body = '';
    for await (const chunk of req) body += chunk;
    feed = { delayMs: 0, ...JSON.parse(body) };
    return res.end('ok');
  }
  if (req.url === '/api/feed') {
    await new Promise((r) => setTimeout(r, feed.delayMs));
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(feed.items));
  }
  const file = files[req.url];
  if (!file) { res.statusCode = 404; return res.end('not found'); }
  res.setHeader('Content-Type', req.url.endsWith('.js') ? 'text/javascript' : 'text/html');
  res.end(await readFile(file));
}).listen(4173);

=============== FILE: public/feed.html ===============
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Harbour feed</title></head>
<body>
  <p data-testid="offline-banner" hidden>You're offline. Showing saved posts.</p>
  <ul data-testid="feed-list"></ul>
  <script>navigator.serviceWorker.register('/sw.js');</script>
  <script src="/feed.js"></script>
</body>
</html>

=============== FILE: public/feed.js ===============
const list = document.querySelector('[data-testid="feed-list"]');
const banner = document.querySelector('[data-testid="offline-banner"]');
const FEED_CACHE = 'feed-data-v3';

function render(items) {
  list.innerHTML = items
    .map((i) => `<li data-testid="feed-item" data-id="${i.id}">${i.title}</li>`)
    .join('');
}

// Saved copy first, then the network copy when it arrives.
async function load() {
  const cache = await caches.open(FEED_CACHE);
  const saved = await cache.match('/api/feed');
  if (saved) render(await saved.json());
  try {
    const res = await fetch('/api/feed');
    await cache.put('/api/feed', res.clone());
    render(await res.json());
    banner.hidden = true;
  } catch {
    banner.hidden = false;
  }
}

window.addEventListener('offline', () => { banner.hidden = false; });
window.addEventListener('online', () => { banner.hidden = true; });

load();

=============== FILE: public/sw.js ===============
const SHELL = 'feed-shell-v3';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/feed', '/feed.js'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__test/')) return;
  event.respondWith(caches.match(event.request).then((hit) => hit ?? fetch(event.request)));
});

=============== FILE: tests/feed.spec.ts ===============
import { test, expect } from '@playwright/test';

test('feed shows the posts from the server', async ({ page, request }) => {
  await request.post('/__test/feed', {
    data: { items: [{ id: 'a1', title: 'Ferry timetable changes' }] },
  });
  await page.goto('/feed');
  await expect(page.getByTestId('feed-item')).toHaveCount(1);
});
