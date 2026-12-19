# Port the last legacy selenium-webdriver test (checkout) to our WDIO suite

## Problem Description

We moved our browser tests to WebdriverIO last quarter. One file is left on the
old selenium-webdriver + mocha setup: `legacy/checkout.test.js`. Once it is
ported we can drop `selenium-webdriver` and the `legacy` script.

The checkout test is the one nobody wants to touch. The cart drawer animates in
after "Add to cart" and the card form lives in a payment provider iframe that is
slow to load in the test environment; that is why the old test has its sleeps.
It has been stable for a year, so please keep its behaviour the same.

Follow the style of `test/specs/login.e2e.ts`, which was ported earlier.

## Output Specification

- Add `test/specs/checkout.e2e.ts` covering everything the legacy test checks.
- Delete `legacy/checkout.test.js`, and remove `selenium-webdriver` and the
  `legacy` script from `package.json`.
- Do not change `wdio.conf.ts`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-e2e",
  "private": true,
  "type": "module",
  "scripts": {
    "e2e": "wdio run ./wdio.conf.ts",
    "legacy": "mocha --timeout 60000 legacy/*.test.js"
  },
  "devDependencies": {
    "@wdio/cli": "^9.4.0",
    "@wdio/local-runner": "^9.4.0",
    "@wdio/mocha-framework": "^9.4.0",
    "@wdio/spec-reporter": "^9.4.0",
    "mocha": "^10.8.0",
    "selenium-webdriver": "^4.27.0"
  }
}

=============== FILE: wdio.conf.ts ===============
export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],
  maxInstances: 2,
  capabilities: [{ browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } }],
  baseUrl: process.env.BASE_URL ?? 'http://localhost:3000',
  waitforTimeout: 10000,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: { ui: 'bdd', timeout: 60000 },
};

=============== FILE: test/specs/login.e2e.ts ===============
import { browser, $, expect } from '@wdio/globals';

describe('login', () => {
  it('signs in with valid credentials', async () => {
    await browser.url('/login');
    await $('#email').setValue('shopper@example.test');
    await $('#password').setValue('Shopper-pass-1');
    await $('button=Sign in').click();
    await expect($('[data-test=account-name]')).toHaveText('Shopper');
  });
});

=============== FILE: legacy/checkout.test.js ===============
import assert from 'node:assert/strict';
import { Builder, By, until } from 'selenium-webdriver';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

describe('checkout', function () {
  let driver;

  before(async () => {
    driver = await new Builder().forBrowser('chrome').build();
  });

  after(async () => {
    await driver.quit();
  });

  it('pays for two books by card', async () => {
    await driver.get(`${BASE}/p/BOOK-001`);
    await driver.findElement(By.css('[data-test=add-to-cart]')).click();
    await driver.sleep(1500); // cart drawer animation
    await driver.get(`${BASE}/p/BOOK-002`);
    await driver.findElement(By.css('[data-test=add-to-cart]')).click();
    await driver.sleep(1500); // cart drawer animation

    await driver.wait(async () => (await driver.findElements(By.css('[data-test=cart-line]'))).length === 2, 5000);
    const total = await driver.findElement(By.css('[data-test=cart-total]')).getText();
    assert.equal(total, '$42.00');

    await driver.findElement(By.css('[data-test=checkout]')).click();
    await driver.sleep(3000); // payment iframe is slow
    await driver.switchTo().frame(await driver.findElement(By.css('iframe[title="Secure card payment"]')));
    await driver.findElement(By.name('cardnumber')).sendKeys('4242 4242 4242 4242');
    await driver.findElement(By.name('exp-date')).sendKeys('12/30');
    await driver.findElement(By.name('cvc')).sendKeys('123');
    await driver.switchTo().defaultContent();

    await driver.findElement(By.xpath("//button[text()='Pay $42.00']")).click();
    await driver.wait(until.elementLocated(By.css('.toast-success')), 10000);
    const msg = await driver.findElement(By.css('.toast-success')).getText();
    assert.match(msg, /Order #\d+ confirmed/);
  });
});
