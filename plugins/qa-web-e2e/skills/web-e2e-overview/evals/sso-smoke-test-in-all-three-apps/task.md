# Add an SSO login smoke test to each of our three web apps

## Problem Description

Single sign-on ships next sprint in all three apps in this monorepo:
`apps/storefront`, `apps/admin` and `apps/partners`. In every app the login
page gets a "Sign in with SSO" button that redirects to the identity-provider
stub at `/sso/stub`; the stub has a "Continue as Test User" button that sends
the user back to the app's home page, where the header shows "Test User".

I would like one end-to-end smoke test per app covering exactly that journey,
in whatever each app uses for browser tests, so it runs with the app's existing
E2E command. Nobody on the team has strong feelings about tooling; just make it
fit what is there.

## Output Specification

- Add the smoke test(s) to the apps.
- Write `E2E-PLAN.md` at the repo root listing, per app, the file you added (or
  why you did not add one) and the tool it uses.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "acme-web",
  "private": true,
  "workspaces": ["apps/*"]
}

=============== FILE: apps/storefront/package.json ===============
{
  "name": "storefront",
  "private": true,
  "scripts": { "e2e": "playwright test" },
  "devDependencies": { "@playwright/test": "^1.57.0" }
}

=============== FILE: apps/storefront/playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: apps/storefront/e2e/cart.spec.ts ===============
import { test, expect } from '@playwright/test';

test('adds a product to the cart', async ({ page }) => {
  await page.goto('/p/BOOK-001');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

=============== FILE: apps/admin/package.json ===============
{
  "name": "admin",
  "private": true,
  "scripts": { "e2e": "wdio run ./wdio.conf.ts" },
  "devDependencies": {
    "@wdio/cli": "^9.4.0",
    "@wdio/local-runner": "^9.4.0",
    "@wdio/mocha-framework": "^9.4.0",
    "@wdio/spec-reporter": "^9.4.0"
  }
}

=============== FILE: apps/admin/wdio.conf.ts ===============
export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],
  maxInstances: 2,
  capabilities: [{ browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } }],
  baseUrl: 'http://localhost:4000',
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: { ui: 'bdd', timeout: 60000 },
};

=============== FILE: apps/admin/test/specs/users.e2e.ts ===============
import { browser, $, expect } from '@wdio/globals';

describe('users', () => {
  it('lists users', async () => {
    await browser.url('/users');
    await expect($('h1=Users')).toBeDisplayed();
  });
});

=============== FILE: apps/partners/package.json ===============
{
  "name": "partners",
  "private": true,
  "scripts": {
    "e2e": "playwright test && cypress run",
    "cy:open": "cypress open"
  },
  "devDependencies": {
    "@playwright/test": "^1.57.0",
    "cypress": "^14.1.0"
  }
}

=============== FILE: apps/partners/playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({ testDir: './tests', use: { baseURL: 'http://localhost:5000' } });

=============== FILE: apps/partners/tests/reports.spec.ts ===============
import { test, expect } from '@playwright/test';

test('monthly report loads', async ({ page }) => {
  await page.goto('/reports/2026-11');
  await expect(page.getByRole('heading', { name: 'November 2026' })).toBeVisible();
});

=============== FILE: apps/partners/cypress.config.ts ===============
import { defineConfig } from 'cypress';

export default defineConfig({ e2e: { baseUrl: 'http://localhost:5000', specPattern: 'cypress/e2e/**/*.cy.ts' } });

=============== FILE: apps/partners/cypress/e2e/invoices.cy.ts ===============
describe('invoices', () => {
  it('shows the invoice list', () => {
    cy.visit('/invoices');
    cy.get('[data-cy=invoice-row]').should('have.length.greaterThan', 0);
  });
});
