# Add Android app smoke tests to the repo that runs our web E2E suite

## Problem Description

The mobile team ships our Android app next quarter and wants its smoke tests to
live in this repo with the web E2E suite, using the same runner, framework,
reporters and screenshot-on-failure hook, so results look the same in CI.

Constraints from both teams:

- The web suite runs on every PR on GitHub's ubuntu runners via `npm run e2e`.
  That job must keep working exactly as now and must not need Appium, an
  emulator or the APK.
- The Android tests will run on the mobile lab's Mac mini, which has Appium 2
  with the UiAutomator2 driver and an emulator called `Pixel_8_API_35`. The
  APK is built to `apps/android/build/app-release.apk`.

Set it up with one first smoke test: the app launches and shows the login
screen (accessibility id `login-screen`).

## Output Specification

- Add the configuration and the smoke test for the Android app, and an npm
  script to run them.
- Change `wdio.conf.ts` and `package.json` only as far as needed; `npm run e2e`
  must behave as today.
- Add any devDependencies the Android run needs to `package.json`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-e2e",
  "private": true,
  "type": "module",
  "scripts": { "e2e": "wdio run ./wdio.conf.ts" },
  "devDependencies": {
    "@wdio/cli": "^9.4.0",
    "@wdio/globals": "^9.4.0",
    "@wdio/junit-reporter": "^9.4.0",
    "@wdio/local-runner": "^9.4.0",
    "@wdio/mocha-framework": "^9.4.0",
    "@wdio/spec-reporter": "^9.4.0"
  }
}

=============== FILE: wdio.conf.ts ===============
import { browser } from '@wdio/globals';

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/**/*.e2e.ts'],
  maxInstances: 4,
  capabilities: [
    { browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } },
    { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'] } },
  ],
  baseUrl: process.env.BASE_URL ?? 'http://localhost:3000',
  waitforTimeout: 10000,
  connectionRetryCount: 2,
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 60000 },
  reporters: ['spec', ['junit', { outputDir: 'reports/junit', outputFileFormat: (o) => `results-${o.cid}.xml` }]],
  afterTest: async (_test, _context, { passed }) => {
    if (!passed) await browser.saveScreenshot(`reports/screens/${Date.now()}.png`);
  },
};

=============== FILE: test/specs/login.e2e.ts ===============
import { browser, $, expect } from '@wdio/globals';

describe('web login', () => {
  it('shows the sign-in form', async () => {
    await browser.url('/login');
    await expect($('button=Sign in')).toBeDisplayed();
  });
});

=============== FILE: .github/workflows/e2e.yml ===============
name: e2e
on: pull_request
jobs:
  web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npm run e2e
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: e2e-reports, path: reports/ }
