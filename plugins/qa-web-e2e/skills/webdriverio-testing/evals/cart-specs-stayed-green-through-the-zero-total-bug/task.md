# Cart specs stayed green while production showed a $0.00 total

## Problem Description

Bug #2291 (fixed last week): for three days, carts with more than two items
showed a total of $0.00 in production. Our WDIO spec "shows the order total"
was green on every run in those three days, against the same build.

It gets worse. To check, I deliberately broke the staging page (removed the
price element from every cart line and set the total to "$0.00"), and the whole
cart spec still passed. Only the discount test fails sometimes, and then passes
on re-run.

I need these specs to actually catch problems. Find out why they cannot fail
and fix them.

## Output Specification

- Fix `test/specs/cart.e2e.ts` and `test/pageobjects/cart.page.ts` so each test
  fails when the behaviour it names is broken.
- Do not change what the tests check or the expected values.
- In your answer, explain for each test why it could not fail before.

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
    "@wdio/local-runner": "^9.4.0",
    "@wdio/mocha-framework": "^9.4.0",
    "@wdio/spec-reporter": "^9.4.0"
  }
}

=============== FILE: wdio.conf.ts ===============
export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/specs/**/*.e2e.ts'],
  capabilities: [{ browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } }],
  baseUrl: process.env.BASE_URL ?? 'http://localhost:3000',
  waitforTimeout: 5000,
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: { ui: 'bdd', timeout: 30000 },
};

=============== FILE: test/pageobjects/cart.page.ts ===============
import { browser, $, $$, expect } from '@wdio/globals';

class CartPage {
  get total() { return $('[data-test=total]'); }
  get lines() { return $$('[data-test=cart-line]'); }
  get discountInput() { return $('#discount'); }

  async open(fixture: string) {
    await browser.url(`/cart?fixture=${fixture}`);
  }

  async expectTotal(text: string) {
    expect(this.total).toHaveText(text);
  }

  async applyDiscount(code: string) {
    await this.discountInput.setValue(code);
    $('button=Apply').click();
  }
}

export default new CartPage();

=============== FILE: test/specs/cart.e2e.ts ===============
import { $, expect } from '@wdio/globals';
import CartPage from '../pageobjects/cart.page';

describe('cart', () => {
  beforeEach(async () => {
    await CartPage.open('three-items');
  });

  it('shows every line item with a price', async () => {
    const lines = await CartPage.lines;
    lines.forEach(async (line) => {
      await expect(line.$('[data-test=line-price]')).toBeDisplayed();
    });
  });

  it('shows the order total', async () => {
    await CartPage.expectTotal('$42.00');
  });

  it('applies the discount code', async () => {
    await CartPage.applyDiscount('WINTER10');
    await expect($('[data-test=discount-row]')).toHaveText('-$4.20');
    await CartPage.expectTotal('$37.80');
  });

  it('shows the item count in the header', async () => {
    await expect($('[data-test=cart-count]')).toHaveText('3');
  });
});
