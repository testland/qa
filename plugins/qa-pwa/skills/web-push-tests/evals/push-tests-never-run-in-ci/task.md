# Our push notification checks never run in CI

## Problem Description

We have three web push checks, and CI runs none of them:

- `tests/e2e/push-subscribe.spec.ts`: Playwright, subscribes the page and
  unsubscribes it again. A contractor wrote it last quarter; it has never run
  in CI.
- `test/subscription-cleanup.test.mjs`: `node --test`, uses a fake push
  client.
- `scripts/live-push-smoke.mjs`: sends one real notification through the real
  push service to our test device.

The repository secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and
`TEST_SUBSCRIPTION_JSON` exist. We want these checks protecting us without
turning every pull request red for reasons that have nothing to do with the
change. You can't run Playwright or reach a push service here.

## Output Specification

- Update `.github/workflows/ci.yml` to run the three checks.
- Fix whatever in `tests/e2e/push-subscribe.spec.ts` or `playwright.config.ts`
  would stop the spec passing on Chromium in CI or make it brittle.
- In your answer, say which check runs on which event and why.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on:
  pull_request:
  push:
    branches: [main]
  release:
    types: [published]
jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm test

=============== FILE: package.json ===============
{
  "name": "harbor-web",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test test/",
    "test:e2e": "playwright test",
    "push:smoke": "node scripts/live-push-smoke.mjs"
  },
  "devDependencies": { "@playwright/test": "^1.57.0", "web-push": "^3.6.7" }
}

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'npm run preview', port: 4173 },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: tests/e2e/push-subscribe.spec.ts ===============
import { test, expect } from '@playwright/test';

const VAPID_PUBLIC_KEY =
  'BOsCA3O5K18BeyFK2iwu6dTng13ylGMfOx2ZaLFsmfe49vJoK7tsfzcGecX9HCGUDapbXrADanxKJSTXSLyjiuA';

test('subscribe and unsubscribe', async ({ page }) => {
  await page.goto('/');
  const sub = await page.evaluate(async (key) => {
    const reg = await navigator.serviceWorker.ready;
    const s = await reg.pushManager.subscribe({ applicationServerKey: key });
    return s.toJSON();
  }, VAPID_PUBLIC_KEY);

  expect(sub.endpoint).toContain('fcm.googleapis.com');
  expect(sub.expirationTime).toBeGreaterThan(Date.now());
  expect(sub.keys?.p256dh).toBeTruthy();
  expect(sub.keys?.auth).toBeTruthy();

  const gone = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    await (await reg.pushManager.getSubscription())?.unsubscribe();
    return (await reg.pushManager.getSubscription()) === null;
  });
  expect(gone).toBe(true);
});

=============== FILE: scripts/live-push-smoke.mjs ===============
import webpush from 'web-push';

webpush.setVapidDetails(
  'mailto:push-team@example.com',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY,
);
const subscription = JSON.parse(process.env.TEST_SUBSCRIPTION_JSON);
const res = await webpush.sendNotification(subscription, JSON.stringify({ title: 'CI smoke' }));
console.log('push service answered', res.statusCode);
