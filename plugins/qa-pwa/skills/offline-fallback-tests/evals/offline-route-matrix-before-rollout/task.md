# Pin each route's offline behaviour before offline mode goes to every desk

## Problem Description

Next sprint we switch offline mode on for every travel desk. Before that, QA
wants the offline behaviour of each route our service worker touches written
down and pinned by Playwright tests, so the next refactor of `public/sw.js`
can't change it without anyone noticing. Today the only offline test is the
smoke test in `tests/offline-smoke.spec.ts`.

The routes the app uses are listed in `docs/routes.md`. CI runs Playwright on
Chromium against the dev server. You can't run Playwright here.

## Output Specification

- `tests/offline-routes.yaml`: one row per route pattern, giving how it
  behaves offline, why, and the name of the test that pins it.
- `tests/offline-routes.spec.ts`: the tests.
- If something in `public/sw.js` shouldn't ship as it is, change it and say
  why in your answer.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/routes.md ===============
# Routes used by the travel desk app

| Route | Returns |
|---|---|
| `/`, `/trips/:id` | Server-rendered HTML pages |
| `/assets/*` | Build output with content-hashed file names |
| `/img/trips/*` | Destination photos uploaded by staff |
| `GET /api/trips` | Upcoming trips for the desk |
| `GET /api/trips/:id` | Trip detail: itinerary, hotel, flight numbers |
| `GET /api/me` | The signed-in agent: name, email, loyalty number |
| `GET /api/payment-methods` | Saved cards (brand, last 4, expiry) and billing address |
| `POST /api/bookings` | Creates a booking |
| `https://stats.example.net/collect` | Analytics beacon |
| anything else | 404 page |

Desk tablets are shared; agents sign in and out at shift change.

=============== FILE: public/sw.js ===============
const VERSION = 'v31';
const PRECACHE = `precache-${VERSION}`;
const RUNTIME = `runtime-${VERSION}`;
const PRECACHE_URLS = ['/', '/offline.html', '/assets/app.4f9c2e1b.js', '/assets/app.91ab0c3d.css'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PRECACHE).then((c) => c.addAll(PRECACHE_URLS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (!key.endsWith(VERSION)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function putInRuntime(request, response) {
  if (response.ok) {
    const cache = await caches.open(RUNTIME);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => putInRuntime(request, res))
        .catch(async () => (await caches.match(request)) ?? caches.match('/offline.html')),
    );
    return;
  }

  if (url.pathname.startsWith('/img/')) {
    event.respondWith(
      caches.match(request).then((hit) => hit ?? fetch(request).then((res) => putInRuntime(request, res))),
    );
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    // Show the cached copy straight away and refresh it in the background.
    event.respondWith((async () => {
      const cached = await caches.match(request);
      const network = fetch(request).then((res) => putInRuntime(request, res));
      return cached ?? network;
    })());
  }
});

=============== FILE: tests/offline-smoke.spec.ts ===============
import { test, expect } from '@playwright/test';

test('site works offline', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.reload();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Upcoming trips' })).toBeVisible();
});

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://localhost:3000', ...devices['Desktop Chrome'] },
  webServer: { command: 'npm run dev', port: 3000, reuseExistingServer: true },
});
