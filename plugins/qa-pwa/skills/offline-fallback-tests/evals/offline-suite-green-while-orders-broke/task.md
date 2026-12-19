# Offline orders broke in 4.18 but the offline suite stayed green

## Problem Description

Release 4.18 broke offline orders. On the warehouse floor, as soon as a
handheld lost Wi-Fi, the orders list went empty and the error toast showed.
`tests/offline.spec.ts` exists to catch exactly this. It was green on 4.18 and
it is still green today on the same code, so it can't see the bug.

I need to know why the suite is blind to this. Then it has to be changed so
it would fail on today's `public/sw.js`, and the service worker fixed. CI runs
the suite with Playwright on Chromium against `tests/server.mjs`. You can't
run Playwright here.

## Output Specification

- Rewrite `tests/offline.spec.ts` so it would catch this regression and pins
  how the orders list behaves with and without a connection.
- Fix `public/sw.js`.
- In your answer, explain why the old suite passed while orders were broken.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://localhost:4173', ...devices['Desktop Chrome'] },
  webServer: { command: 'node tests/server.mjs', port: 4173 },
});

=============== FILE: tests/server.mjs ===============
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript' };
const orders = [
  { id: 'SO-1041', customer: 'Dockside Supply', lines: 4 },
  { id: 'SO-1042', customer: 'Northpier Marine', lines: 1 },
  { id: 'SO-1043', customer: 'Gull Bay Traders', lines: 7 },
];

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/orders') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(orders));
  }
  const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  try {
    const body = await readFile(join('public', file));
    res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end('not found');
  }
}).listen(4173);

=============== FILE: public/index.html ===============
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Floor orders</title></head>
<body>
  <ul id="orders"></ul>
  <p id="toast" data-testid="error-toast" hidden>Couldn't load orders.</p>
  <script src="/app.js"></script>
</body>
</html>

=============== FILE: public/app.js ===============
const list = document.querySelector('#orders');
const toast = document.querySelector('#toast');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');

async function loadOrders() {
  try {
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error(String(res.status));
    const orders = await res.json();
    list.innerHTML = orders
      .map((o) => `<li data-testid="order-row">${o.id} - ${o.customer} - ${o.lines} lines</li>`)
      .join('');
  } catch {
    list.innerHTML = '';
    toast.hidden = false;
  }
}

loadOrders();

=============== FILE: public/sw.js ===============
const SHELL = 'shell-v18';
const DATA = 'orders-v18';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(['/', '/app.js'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key !== SHELL && key !== DATA) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.pathname === '/api/orders') {
    // Network first so the floor sees live orders; cached copy for when Wi-Fi drops.
    event.respondWith(
      fetch(request)
        .then((response) => {
          caches.open(DATA).then((cache) => cache.put(request, response));
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // App shell: cache first.
  event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
});

=============== FILE: tests/offline.spec.ts ===============
import { test, expect, type Page } from '@playwright/test';

// Simulate losing Wi-Fi: every request fails, so the service worker
// has to answer from its caches.
async function goOffline(page: Page) {
  await page.route('**/*', (route) => route.abort('internetdisconnected'));
}

test('orders list still shows when the connection drops', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('order-row')).toHaveCount(3);

  await goOffline(page);
  await page.reload();

  await expect(page.getByTestId('order-row')).toHaveCount(3);
  await expect(page.getByTestId('error-toast')).toBeHidden();
});
