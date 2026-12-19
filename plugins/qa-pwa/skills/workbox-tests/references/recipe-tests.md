# Per-recipe runtime test templates

Contents:

- Shared helper: start from a controlled page
- pageCache()
- offlineFallback()
- googleFontsCache()
- staticResourceCache()
- warmStrategyCache()

Companion detail for `workbox-tests`. The `imageCache()` 60-entry-cap test is
the representative core inline in Step 4; these are the other five recipe
templates. Each retains the recipe's test-invariant default (timeout, entry
count, TTL) but drops the verbatim doc prose. Defaults are the Workbox v7.x
values per wb-recipes - re-pin at the recipe page on a major upgrade.

## Shared helper: start from a controlled page

A page loaded before the worker activated stays uncontrolled until its next
load unless the worker claims clients (mdn-claim), and `networkidle` does not
change that. Each template below starts with this helper:

```ts
// tests/helpers/goto-controlled.ts
export async function gotoControlled(page, url) {
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
}
```

## pageCache()

Network-first for HTML navigations with a 3-second `networkTimeoutSeconds`
default - cache serves once network exceeds the timeout:

```ts
import { test, expect } from '@playwright/test';
import { gotoControlled } from './helpers/goto-controlled';

test('pageCache() falls back to cache when network exceeds 3s', async ({ page, context }) => {
  await gotoControlled(page, 'https://localhost:3000/');

  // Slow the network past the 3s networkTimeoutSeconds default
  await context.route('**/*.html', async route => {
    await new Promise(r => setTimeout(r, 5_000));
    await route.continue();
  });

  await page.goto('https://localhost:3000/');
  // Cached shell should serve before the 5s slow network resolves
  await expect(page.locator('h1')).toBeVisible({ timeout: 4_500 });
});
```

## offlineFallback()

Serves the `offline.html` default on a navigation routing error while offline
(swap the target if the project overrides `pageFallback`):

```ts
test('offlineFallback() serves offline.html on navigation failure', async ({ page, context }) => {
  await gotoControlled(page, 'https://localhost:3000/');

  await context.setOffline(true);
  const resp = await page.goto('https://localhost:3000/never-cached');
  expect(resp?.status()).toBe(200);
  await expect(page.locator('text=/offline/i')).toBeVisible();
});
```

## googleFontsCache()

Stale-while-revalidate for stylesheets, cache-first for font files, with
defaults of 30 font files cached for one year:

```ts
test('googleFontsCache stylesheet uses stale-while-revalidate', async ({ page, context }) => {
  // googleFontsCache() matches by origin (fonts.googleapis.com), so fetch() works here
  await gotoControlled(page, 'https://localhost:3000/');

  await context.setOffline(true);
  const status = await page.evaluate(() =>
    fetch('https://fonts.googleapis.com/css2?family=Inter').then(r => r.status).catch(() => 0)
  );
  // Stale cache must respond offline
  expect(status).toBe(200);
});
```

## staticResourceCache()

Stale-while-revalidate for CSS, JavaScript, and Web Worker requests. It
matches `request.destination` `style`, `script` or `worker` (wb-static-src), and
a `fetch()` call has the empty destination (mdn-destination), so let the page's
own `<link rel="stylesheet">` load the file and read the cache:

```ts
test('staticResourceCache caches the page stylesheet', async ({ page, context }) => {
  // The page loads /styles/app.css via <link>; pick a stylesheet outside the precache
  await gotoControlled(page, 'https://localhost:3000/');

  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');

  await expect.poll(() => sw.evaluate(async () => {
    const cache = await caches.open('static-resources');
    return (await cache.keys()).some((r) => r.url.endsWith('/styles/app.css'));
  })).toBe(true);
});
```

## warmStrategyCache()

Loads the declared URL list into the cache during the SW install phase - pin
which URLs are warmed:

```ts
test('warmStrategyCache() warms the declared URL list on install', async ({ context, page }) => {
  await page.goto('https://localhost:3000/');
  await page.evaluate(() => navigator.serviceWorker.ready);   // install (and warming) finished
  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');

  // SW install phase warms a known URL - pin it
  const warmed = await sw.evaluate(async () => {
    const names = await caches.keys();
    for (const n of names) {
      const cache = await caches.open(n);
      const keys = await cache.keys();
      if (keys.some(k => k.url.endsWith('/critical-data.json'))) return true;
    }
    return false;
  });
  expect(warmed).toBe(true);
});
```

Source references:

- wb-recipes: https://developer.chrome.com/docs/workbox/modules/workbox-recipes
- wb-static-src: https://github.com/GoogleChrome/workbox/blob/v7.4.1/packages/workbox-recipes/src/staticResourceCache.ts (accessed 2026-12-19)
- mdn-destination: https://developer.mozilla.org/en-US/docs/Web/API/Request/destination (accessed 2026-12-19)
- mdn-claim: https://developer.mozilla.org/en-US/docs/Web/API/Clients/claim (accessed 2026-12-19)
