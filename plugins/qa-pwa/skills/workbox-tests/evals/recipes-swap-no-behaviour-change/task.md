# PR 482 swaps our Workbox routes for recipes and claims no behaviour change

## Problem Description

PR 482 replaces the hand-written Workbox routes in `src/sw.js` with the
Workbox recipes in `src/sw.next.js`. The description says "pure refactor, no
behaviour change, 40 fewer lines".

I don't believe the "no behaviour change" part. Before we merge, I want two
things. First, a written list of everything a user or the device would
notice differently, with the old and new values. Second, Playwright tests
pinning what the new worker actually does, so a later Workbox upgrade can't
shift it without a red build.

There is no `node_modules` in this checkout, and you can't look anything up
online. Work from the code. CI runs Playwright on Chromium against
`npm run preview`, which serves the built worker at `/sw.js` along with a
gallery page at `/gallery` that has 80 distinct images. You can't run
Playwright here.

## Output Specification

- `docs/sw-behaviour-changes.md`: each difference between `src/sw.js` and
  `src/sw.next.js`, with the old value, the new value and who notices.
- `tests/sw-recipes.spec.ts`: Playwright tests pinning the new worker's
  caching behaviour.
- If the PR needs a change before it can merge, put it in `src/sw.next.js`
  and explain it.

## Input Files

Extract the following files before beginning.

=============== FILE: src/sw.js ===============
import { precacheAndRoute, matchPrecache } from 'workbox-precaching';
import { registerRoute, setCatchHandler } from 'workbox-routing';
import { NetworkFirst, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

precacheAndRoute(self.__WB_MANIFEST);

registerRoute(
  ({ request }) => request.mode === 'navigate',
  new NetworkFirst({
    cacheName: 'html-pages',
    networkTimeoutSeconds: 5,
    plugins: [new CacheableResponsePlugin({ statuses: [200] })],
  }),
);

registerRoute(
  ({ request }) => ['style', 'script', 'worker'].includes(request.destination),
  new StaleWhileRevalidate({ cacheName: 'assets' }),
);

registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'img-cache',
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 7 * 24 * 60 * 60 }),
    ],
  }),
);

setCatchHandler(async ({ request }) =>
  request.destination === 'document'
    ? (await matchPrecache('/offline.html')) ?? Response.error()
    : Response.error(),
);

=============== FILE: src/sw.next.js ===============
import { precacheAndRoute } from 'workbox-precaching';
import { pageCache, staticResourceCache, imageCache, offlineFallback } from 'workbox-recipes';

precacheAndRoute(self.__WB_MANIFEST);

pageCache();
staticResourceCache();
imageCache();
offlineFallback();

=============== FILE: tests/sw-smoke.spec.ts ===============
import { test, expect } from '@playwright/test';

test('service worker registers', async ({ page }) => {
  await page.goto('/');
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toBe('http://localhost:4173/');
});

=============== FILE: src/register-sw.js ===============
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://localhost:4173', ...devices['Desktop Chrome'] },
  webServer: { command: 'npm run build && npm run preview', port: 4173 },
});
