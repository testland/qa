# Our Workbox service worker has no tests at all

## Problem Description

Our service worker (`src/sw.js`, built with Workbox `injectManifest` using
`workbox-config.cjs`) has no tests. Last week's deploy also changed
`offline.html` (new support phone number), yet people who already had the app
kept seeing the old page, and nobody can say why.

The PR job runs `npm run build` and then `npm test` (`node --test test/`). It
has no browser. Playwright on Chromium runs nightly against `npm run preview`,
where `/gallery` renders 150 different images. We'd like as much as possible
to fail in the PR job rather than the nightly run.

`dist/sw.js` is today's build output, with the Workbox runtime trimmed out so
it fits in this ticket.

## Output Specification

- `test/sw-build.test.mjs`: the worker checks that can run in the PR job
  (`node --test`, no new packages). It must pass against the `dist/sw.js` you
  end up with.
- `tests/sw-runtime.spec.ts`: the worker checks that need the nightly
  Playwright run.
- Fix the cause of the stale `offline.html`. If the fix changes the build
  output, update `dist/sw.js` to what the build would produce.
- In your answer, say why each check lives where it does.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "harbor-web",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "vite build && workbox injectManifest workbox-config.cjs",
    "preview": "node scripts/preview.mjs",
    "test": "node --test test/",
    "test:e2e": "playwright test"
  }
}

=============== FILE: workbox-config.cjs ===============
module.exports = {
  swSrc: 'src/sw.js',
  swDest: 'dist/sw.js',
  globDirectory: 'dist',
  globPatterns: ['index.html', 'assets/**/*.{js,css,svg}', 'manifest.webmanifest'],
  dontCacheBustURLsMatching: /-[0-9a-f]{8}\./,
  additionalManifestEntries: ['/offline.html'],
};

=============== FILE: src/sw.js ===============
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { pageCache, imageCache, offlineFallback } from 'workbox-recipes';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

pageCache();
imageCache({ maxEntries: 120 });
offlineFallback({ pageFallback: '/offline.html' });

=============== FILE: dist/sw.js ===============
/* workbox-precaching, workbox-routing, workbox-strategies, workbox-expiration,
   workbox-recipes runtime: trimmed */
cleanupOutdatedCaches();
precacheAndRoute([{"revision":"3b1f0c9e2a7d4c51","url":"index.html"},{"revision":null,"url":"assets/index-3f9a1c2b.js"},{"revision":null,"url":"assets/index-8e21d0aa.css"},{"revision":null,"url":"assets/logo-77c1e0b4.svg"},{"revision":"9f0e4d2a11c3b7e8","url":"manifest.webmanifest"},{"revision":null,"url":"/offline.html"}]);

pageCache();
imageCache({ maxEntries: 120 });
offlineFallback({ pageFallback: '/offline.html' });

=============== FILE: tests/smoke.spec.ts ===============
import { test, expect } from '@playwright/test';

test('home renders', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
