# Generic install-flow test recipes

Reference for `add-to-homescreen-flow-tests`: standalone,
copy-paste install-flow test recipes (manifest validation,
`beforeinstallprompt` capture, `appinstalled` analytics, iOS metadata,
`display-mode` MQ) usable without running the full per-PWA suite
builder in the main skill.

Per Chrome's [install criteria] (accessed 2026-12-19), installability
requires HTTPS and a Web App Manifest with `short_name` or `name`,
`start_url`, a 192px and a 512px icon, a `display` of `fullscreen`,
`standalone`, `minimal-ui` or `window-controls-overlay`, and no
`prefer_related_applications: true`. The criteria list no service
worker: Chrome dropped that requirement in 108 on mobile and 112 on
desktop ([installability update], accessed 2026-12-19).

## When to use

- Pre-release: validate the manifest meets installability criteria
  on Chrome/Edge/Android.
- Regression: ensure a manifest change didn't break install
  eligibility.
- UX testing: the in-app install prompt fires when expected and
  records `outcome` for analytics.

## Step 1 - Validate manifest fields

```ts
import { test, expect } from '@playwright/test';

test('manifest meets installability criteria', async ({ page, request }) => {
  await page.goto('https://localhost:3000');

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toBeTruthy();

  const manifestUrl = new URL(manifestHref!, page.url()).toString();
  const manifest = await (await request.get(manifestUrl)).json();

  // Per https://web.dev/articles/install-criteria: "short_name or name" (either one)
  expect(manifest.name || manifest.short_name).toBeTruthy();
  expect(['fullscreen', 'standalone', 'minimal-ui', 'window-controls-overlay']).toContain(manifest.display);
  expect(manifest.start_url).toBeTruthy();
  expect(manifest.prefer_related_applications === undefined || manifest.prefer_related_applications === false).toBe(true);

  // Per install-criteria: "icons - must include a 192px and a 512px icon"
  const has192 = manifest.icons?.some((i: any) => /(^|\s)192x192(\s|$)/.test(i.sizes ?? ''));
  const has512 = manifest.icons?.some((i: any) => /(^|\s)512x512(\s|$)/.test(i.sizes ?? ''));
  expect(has192 && has512).toBe(true);
});
```

Per the [PWA installation guide]: manifest fields drive desktop
install badge + Android WebAPK minting + iOS home-screen icon.

## Step 2 - Validate service worker registered (offline support)

Not an install criterion (see the top of this file): run this check only
when the PWA ships a service worker for offline support.

```ts
test('service worker registered (offline support, not an install criterion)', async ({ page, context }) => {
  await page.goto('https://localhost:3000');

  let [sw] = context.serviceWorkers();
  if (!sw) sw = await context.waitForEvent('serviceworker');

  expect(sw.url()).toBeTruthy();
});
```

Cross-ref `service-worker-lifecycle-tests` for SW lifecycle testing.

## Step 3 - Trigger and capture `beforeinstallprompt`

```ts
test('beforeinstallprompt fires; user accept resolves', async ({ page }) => {
  await page.goto('https://localhost:3000');

  const prompt = await page.evaluate(() => {
    return new Promise<{ platforms: string[] }>((resolve) => {
      window.addEventListener('beforeinstallprompt', (e: any) => {
        e.preventDefault();
        // Stash for app's "Install" button handler
        (window as any).__deferredPrompt = e;
        resolve({ platforms: e.platforms });
      });
    });
  });

  expect(prompt.platforms).toContain('web');

  // Click app's Install button → triggers stored prompt.prompt()
  await page.click('[data-testid="install-pwa"]');

  const outcome = await page.evaluate(async () => {
    const p = (window as any).__deferredPrompt;
    p.prompt();
    const choice = await p.userChoice;
    return choice.outcome; // 'accepted' | 'dismissed'
  });

  expect(['accepted', 'dismissed']).toContain(outcome);
});
```

Note: `beforeinstallprompt` only fires when Chromium's heuristics +
Step 1 + Step 2 criteria pass + the user has not already installed.
Test environments may need `--enable-features=InstallPromptForApp`.

## Step 4 - Verify `appinstalled` event analytics

```ts
test('appinstalled fires after acceptance', async ({ page }) => {
  await page.goto('https://localhost:3000');
  // ... trigger prompt as Step 3 ...

  const installed = await page.evaluate(() => {
    return new Promise<boolean>((resolve) => {
      window.addEventListener('appinstalled', () => resolve(true));
      // Wait up to 5s
      setTimeout(() => resolve(false), 5000);
    });
  });
  expect(installed).toBe(true);
});
```

Useful for analytics: increment install counter on this event.

## Step 5 - iOS path (manual / advisory)

Per the [PWA installation guide]: iOS/iPadOS requires manual install
via Share menu → "Add to Home Screen". Cannot be triggered
programmatically. Test by:

- Manual smoke test on real iOS Safari + iPadOS Safari before each
  release.
- Verify the manifest's `apple-touch-icon` link tag is present + the
  icon resolves.

```ts
test('iOS install metadata present', async ({ page }) => {
  await page.goto('https://localhost:3000');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"][content="yes"]')).toHaveCount(1);
});
```

## Step 6 - Display-mode media query test

After install, display mode shifts. Detect:

```ts
test('display-mode standalone after install', async ({ page }) => {
  // Simulate installed mode
  await page.emulateMedia({ media: 'screen', forcedColors: 'none' });
  // Playwright doesn't natively emulate display-mode; use launch arg:
  // chromium.launchPersistentContext(dir, { args: ['--app=https://localhost:3000'] })

  const isStandalone = await page.evaluate(() =>
    matchMedia('(display-mode: standalone)').matches
  );
  expect(isStandalone).toBe(true);
});
```

Apps often hide the "Install" button when already installed - 
check via `display-mode: standalone` MQ.

## Anti-patterns

| Anti-pattern | Why it fails | Fix |
|---|---|---|
| Gate install on a registered SW | The [install criteria] list no service worker, so the check fails installable apps | Keep the SW check (Step 2) separate from the install gate (Step 1) |
| Manifest in subdir without `scope` | `start_url` outside scope; install fails silently | Set explicit `scope` matching `start_url` parent |
| Skip the 512x512 icon | The [install criteria] require a 192px and a 512px icon; without both, install is not offered | Step 1 enforces both 192 + 512 |
| Trigger `prompt()` automatically on page load | Browser blocks; users hate it | Always require user gesture (Step 3 stores deferred prompt) |
| Test only on Chromium | iOS / Firefox install behavior differs | Step 5 covers iOS metadata; manual smoke on each browser |

## Limitations

- iOS install is fully manual; cannot be programmatically triggered
  or asserted on real devices via Playwright.
- Chromium installability heuristics evolve; the [PWA installation
  guide] is the authoritative source for current criteria.
- Some embedded WebViews (Android WebView, iOS WKWebView in apps)
  do not expose install prompts at all.

## References

- [PWA installation guide] - manifest requirements, install criteria,
  per-platform behavior
- [install criteria] - Chrome's installability criteria, accessed 2026-12-19
- [installability update] - Chrome removed the service-worker requirement
  (108 mobile, 112 desktop), accessed 2026-12-19

[PWA installation guide]: https://web.dev/learn/pwa/installation
[install criteria]: https://web.dev/articles/install-criteria
[installability update]: https://developer.chrome.com/blog/update-install-criteria
