---
name: webdriverio-testing
description: "Use for any question or task about WebdriverIO, including converting Selenium code to WDIO and one runner for web and Appium mobile tests: npm init wdio scaffolding, services for Sauce Labs, BrowserStack, Appium and DevTools, spec, Allure and JUnit reporters, and Mocha, Jasmine or Cucumber frameworks."
---

# webdriverio-testing

## Overview

WebdriverIO (wdio) is a JavaScript / TypeScript E2E framework
built on the W3C WebDriver protocol. It differentiates from
Selenium by:

- Modern JS/TS API.
- Service architecture (browserstack, sauce, appium, devtools).
- Built-in framework integrations (Mocha, Jasmine, Cucumber).
- Two automation protocols: WebDriver BiDi (the default since v9) and
  WebDriver classic. Chrome DevTools Protocol access goes through
  Puppeteer (`browser.getPuppeteer()`); the CDP-based `devtools`
  automation protocol was removed in v9.

## When to use

- A JS/TS project wants WebDriver-protocol compatibility (legacy
  systems / device farms).
- Service-based architecture matters (BrowserStack / Sauce Labs
  via wdio services is clean).
- Team already on Mocha or Jasmine; wants Cucumber-style BDD via
  wdio-cucumber-framework.
- Cross-platform via Appium service (mobile + web in one runner).

For pure-modern E2E, Playwright is simpler. For non-WebDriver
architecture, Cypress.

## Step 1 - Scaffold

```bash
npm init wdio@latest
```

Interactive prompts pick:

- Test runner type (E2E for browsers, mobile via appium).
- Framework (Mocha / Jasmine / Cucumber).
- Reporters (spec, allure, junit, etc.).
- Services (browserstack, sauce, appium, devtools, ...).
- Browser(s) to test.

What lands: `wdio.conf.ts` + `tests/specs/*.e2e.ts` +
`package.json` updates.

## Step 2 - Configure

```typescript
// wdio.conf.ts
export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./tests/specs/**/*.e2e.ts'],
  exclude: [],
  maxInstances: 4,
  capabilities: [
    {
      browserName: 'chrome',
      'goog:chromeOptions': { args: ['--headless=new'] },
    },
    {
      browserName: 'firefox',
      'moz:firefoxOptions': { args: ['-headless'] },
    },
  ],
  baseUrl: 'http://localhost:3000',
  framework: 'mocha',
  reporters: ['spec', ['junit', { outputDir: 'reports/junit' }]],
  mochaOpts: { ui: 'bdd', timeout: 30000 },
};
```

`maxInstances: 4` runs 4 specs in parallel. No driver service is needed:
since v8.14 WebdriverIO downloads and starts Chromedriver and Geckodriver
itself, and starts none when `hostname` / `port` point at a grid or cloud.

## Step 3 - Author a test (Mocha)

```typescript
// tests/specs/checkout.e2e.ts
import { browser, $, expect } from '@wdio/globals';

describe('Checkout flow', () => {
  beforeEach(async () => {
    await browser.url('/login');
    await $('[data-testid=email]').setValue('user@example.com');
    await $('[data-testid=password]').setValue('pwd');
    await $('button[type=submit]').click();
    await expect($('h1=Welcome')).toBeDisplayed();
  });

  it('completes checkout', async () => {
    await browser.url('/products/BOOK-001');
    await $('[data-testid=add-to-cart]').click();
    await expect($('[data-testid=cart-count]')).toHaveText('1');

    await browser.url('/checkout');
    await $('[name=card]').setValue('4242 4242 4242 4242');
    await $('button=Place order').click();
    await expect($('h1=Order confirmed')).toBeDisplayed();
  });
});
```

The `$` selector returns a wdio element (Promise-wrapped); methods
auto-wait. `expect` is expect-webdriverio (also injected as a global);
Chai's `expect` has none of its matchers (`toBeDisplayed`, `toHaveText`),
so never import it over the WDIO one. WDIO selectors have shortcuts:

- `$('h1=Welcome')` - text equals
- `$('h1*=Welcome')` - text contains
- `$('[data-testid=foo]')` - CSS selector
- `$('//button[@type="submit"]')` - XPath

## Step 4 - Services

```typescript
// Cloud credentials are top-level config options, not service options.
user: process.env.BROWSERSTACK_USERNAME, // or SAUCE_USERNAME
key: process.env.BROWSERSTACK_ACCESS_KEY, // or SAUCE_ACCESS_KEY
services: [
  // Cloud device farms (one per config)
  ['browserstack', { browserstackLocal: true }],
  // ['sauce', { sauceConnect: true }],

  // Mobile
  ['appium', { command: 'appium', args: { port: 4723 } }],

  // DevTools UI: live debugging dashboard and trace files (@wdio/devtools-service)
  'devtools',
];
```

Services handle setup / teardown; tests connect via the configured
capability.

## Step 5 - Run

```bash
# Run all specs
npx wdio run wdio.conf.ts

# Specific spec
npx wdio run wdio.conf.ts --spec ./tests/specs/checkout.e2e.ts

# Watch mode
npx wdio run wdio.conf.ts --watch
```

## Step 6 - Cucumber framework (BDD)

```typescript
// wdio.conf.ts
framework: 'cucumber',
specs: ['./features/**/*.feature'],
cucumberOpts: {
  require: ['./features/step-definitions/**/*.ts'],
  backtrace: false,
  requireModule: ['ts-node/register'],
  timeout: 60000,
},
```

```gherkin
# features/checkout.feature
Feature: Checkout

  Scenario: Complete a successful checkout
    Given I am logged in as "user@example.com"
    When I add "BOOK-001" to my cart
    And I complete checkout
    Then I see the order confirmation
```

```typescript
// features/step-definitions/checkout.steps.ts
import { Given, When, Then } from '@wdio/cucumber-framework';
import { $ } from '@wdio/globals';

Given(/^I am logged in as "(.+)"$/, async (email) => {
  await browser.url('/login');
  await $('[data-testid=email]').setValue(email);
  await $('[data-testid=password]').setValue('pwd');
  await $('button[type=submit]').click();
});

// ... etc.
```

Pairs with `cucumber-testing` (in the qa-bdd plugin)
conventions for the Gherkin layer.

## Step 7 - CI integration

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: '22' }
      - run: npm ci
      - run: npx wdio run wdio.conf.ts
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: wdio-reports
          path: reports/
```

JUnit XML in `reports/junit/` feeds
`junit-xml-analysis` (in the qa-test-reporting plugin).

## Anti-patterns

| Anti-pattern                                                          | Why it fails                                                              | Fix |
|-----------------------------------------------------------------------|---------------------------------------------------------------------------|-----|
| Forgetting `await` on commands                                         | Returns a Promise; subsequent steps race.                                 | Always `await`. TypeScript's `strict` does not flag it; lint with `@typescript-eslint/no-floating-promises`, plus eslint-plugin-wdio's `wdio/await-expect` for assertions. |
| `browser.pause(2000)`                                                   | Flaky; defeats wdio's auto-waits.                                         | Trust assertion auto-waits; explicit waits when needed via `waitFor*`. |
| Massive `wdio.conf.ts`                                                  | Hard to navigate; merge conflicts.                                        | Split into env-specific configs; share via spread. |
| Keeping driver services (`chromedriver`, `geckodriver`, `selenium-standalone`) on v8.14+ | WDIO already downloads and starts the drivers; the services are redundant. | Remove them; set `hostname` / `port` only to use your own driver or grid. |
| Running mobile + web in same wdio.conf.ts                              | Tightly coupled config; hard to maintain.                                | Separate configs per stack. |

## Limitations

- **Async-await everywhere.** Forgetting an `await` is the #1
  bug source.
- **Service config can be opaque.** Per-service docs vary.
- **Smaller community than Playwright / Cypress.** Stack overflow
  hit rate lower.

## References

- WebdriverIO at `webdriver.io`. Sources for the version notes above, accessed 2026-12-19: [v9 release](https://webdriver.io/blog/2024/08/15/webdriverio-v9-release) (BiDi default; `devtools` package and protocol removed; `getPuppeteer`), [automation protocols](https://webdriver.io/docs/automationProtocols/), [driver binaries](https://webdriver.io/docs/driverbinaries/) and [driver management](https://webdriver.io/blog/2023/07/31/driver-management) (automatic drivers since v8.14; driver services no longer needed), [assertion](https://webdriver.io/docs/assertion/) (`expect` from `@wdio/globals`, not Chai), [@wdio/devtools-service](https://www.npmjs.com/package/@wdio/devtools-service).
- Cloud credentials: the [BrowserStack](https://github.com/browserstack/wdio-browserstack-service/blob/main/packages/browserstack-service/README.md) and [Sauce](https://github.com/webdriverio/webdriverio/blob/main/packages/wdio-sauce-service/README.md) service READMEs (top-level `user` / `key`), accessed 2026-12-19.
- Missing-await linting: [eslint-plugin-wdio](https://www.npmjs.com/package/eslint-plugin-wdio), [no-floating-promises](https://typescript-eslint.io/rules/no-floating-promises/) and [tsconfig `strict`](https://www.typescriptlang.org/tsconfig/#strict), accessed 2026-12-19.
- `playwright-testing`,
  `cypress-testing`,
  `selenium-testing` - alternatives.
- `appium-testing` - wdio's appium service uses Appium underneath.
- `cucumber-testing` - wdio's cucumber framework integration.
