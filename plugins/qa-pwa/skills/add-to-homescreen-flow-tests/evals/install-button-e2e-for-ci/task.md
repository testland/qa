# Extend the Install button E2E suite before the install campaign

## Problem Description

Marketing starts pushing "install the app" next month, so QA wants the Install
flow covered end to end in CI. Today `tests/e2e/install.spec.ts` only checks
that the button is hidden on load and appears once the browser offers install.
Headless Chromium in CI never offers install on its own, so we fake that with
the `offerInstall` helper.

Still uncovered:

- clicking Install and accepting the browser dialog;
- clicking Install and dismissing it (the button must go away in both cases);
- opening the app from the home screen or app launcher: the button must never
  show there;
- iPhone users. Safari never offers the browser prompt, so the `iphone` project
  needs its own checks for what an iPhone user needs to add us to the home
  screen properly.

The suite runs in CI on the `chromium` and `iphone` projects in
`playwright.config.ts`. You can't run Playwright here; write the spec as it
should run in CI.

## Output Specification

- Extend `tests/e2e/install.spec.ts`, and change `tests/e2e/helpers.ts` if you
  need to, to cover the cases above.
- Don't change `public/install.js` unless a test shows it is wrong. If you do,
  say why.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'npm run serve', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
  ],
});

=============== FILE: public/index.html ===============
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Harbor Notes</title>
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png">
  <meta name="theme-color" content="#0b1d2a">
</head>
<body>
  <header>
    <h1>Harbor Notes</h1>
    <button id="install" data-testid="install-pwa" hidden>Install Harbor</button>
  </header>
  <main id="notes"></main>
  <script type="module" src="/install.js"></script>
</body>
</html>

=============== FILE: public/install.js ===============
const button = document.querySelector('#install');
let deferredPrompt = null;

const standalone = window.matchMedia('(display-mode: standalone)').matches;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  if (standalone) return;
  deferredPrompt = event;
  button.hidden = false;
});

button.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  button.hidden = true;
  console.info('install outcome', outcome);
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  button.hidden = true;
});

=============== FILE: tests/e2e/helpers.ts ===============
import type { Page } from '@playwright/test';

// Chromium won't fire beforeinstallprompt in headless CI, so fake it.
export async function offerInstall(page: Page) {
  await page.evaluate(() => {
    window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true }));
  });
}

=============== FILE: tests/e2e/install.spec.ts ===============
import { test, expect } from '@playwright/test';
import { offerInstall } from './helpers';

test('Install button is hidden until the browser offers install', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('install-pwa')).toBeHidden();
});

test('Install button appears when the browser offers install', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium offers beforeinstallprompt');
  await page.goto('/');
  await offerInstall(page);
  await expect(page.getByTestId('install-pwa')).toBeVisible();
});
