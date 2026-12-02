# Checkout tests repeat every selector, and the last login change touched all of them

## Problem Description

`tests/checkout.test.js` drives the shop UI through `harness/fake-browser.js`, an
in-memory stand-in we use so the suite runs in CI without a real browser. The
fake enforces which selectors exist on which page, so a selector used on the
wrong page throws, the same way the real UI would time out.

Every test talks to the browser directly with raw selector strings. When the
sign-in form's ids changed last sprint, the same edit had to be made in four
places, and two of the tests broke in review because someone missed one. The
checkout redesign lands next month and will move most of the cart and
confirmation selectors again.

We want the tests rewritten against page objects so that the next selector
change is a one-file edit, and so that a test reads as the shopper's journey
rather than a list of clicks.

## Output Specification

1. Add page objects under `pages/`, one module per page the tests visit.
2. Rewrite `tests/checkout.test.js` to use them. No raw selector string may
   remain in the test file.
3. Every behaviour the four tests check today must still be checked.
4. Do not change `harness/fake-browser.js`.

Run `npm test` before you finish; it must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-ui-tests",
  "version": "0.9.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: harness/fake-browser.js ===============
'use strict';

const PRICES = { 'sku-tea': 4.5, 'sku-mug': 12, 'sku-kettle': 39 };

const PAGES = {
  '/login': [/^#login-email$/, /^#login-password$/, /^#login-submit$/, /^#login-error$/],
  '/catalog': [/^\[data-add="sku-[a-z]+"\]$/, /^#go-to-cart$/, /^#cart-count$/],
  '/cart': [/^\[data-remove="sku-[a-z]+"\]$/, /^#cart-total$/, /^#cart-count$/, /^#checkout$/],
  '/confirmation': [/^#order-number$/],
};

class FakeBrowser {
  constructor() {
    this.path = '/login';
    this.fields = {};
    this.user = null;
    this.cart = [];
    this.lastOrder = null;
  }

  url() {
    return this.path;
  }

  goto(path) {
    this.path = this.user || path === '/login' ? path : '/login';
  }

  fill(selector, value) {
    this.#require(selector);
    this.fields[selector] = value;
  }

  click(selector) {
    this.#require(selector);
    if (selector === '#login-submit') {
      if (this.fields['#login-password'] === 'correct-horse') {
        this.user = this.fields['#login-email'];
        this.path = '/catalog';
      }
      return;
    }
    const add = selector.match(/^\[data-add="(.+)"\]$/);
    if (add) return void this.cart.push(add[1]);
    const remove = selector.match(/^\[data-remove="(.+)"\]$/);
    if (remove) return void this.cart.splice(this.cart.indexOf(remove[1]), 1);
    if (selector === '#go-to-cart') this.path = '/cart';
    if (selector === '#checkout') {
      this.lastOrder = `ORD-${1000 + this.cart.length}`;
      this.cart = [];
      this.path = '/confirmation';
    }
  }

  text(selector) {
    this.#require(selector);
    if (selector === '#cart-count') return String(this.cart.length);
    if (selector === '#cart-total') {
      return this.cart.reduce((sum, sku) => sum + PRICES[sku], 0).toFixed(2);
    }
    if (selector === '#order-number') return this.lastOrder;
    if (selector === '#login-error') return this.user ? '' : 'Invalid email or password';
    return '';
  }

  #require(selector) {
    const known = PAGES[this.path] || [];
    if (!known.some((pattern) => pattern.test(selector))) {
      throw new Error(`No element ${selector} on ${this.path}`);
    }
  }
}

module.exports = { FakeBrowser };

=============== FILE: tests/checkout.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { FakeBrowser } = require('../harness/fake-browser');

test('cart total for two items', () => {
  const browser = new FakeBrowser();
  browser.goto('/login');
  browser.fill('#login-email', 'shopper@example.test');
  browser.fill('#login-password', 'correct-horse');
  browser.click('#login-submit');
  assert.equal(browser.url(), '/catalog');
  browser.click('[data-add="sku-tea"]');
  browser.click('[data-add="sku-mug"]');
  assert.equal(browser.text('#cart-count'), '2');
  browser.click('#go-to-cart');
  assert.equal(browser.text('#cart-total'), '16.50');
});

test('removing an item updates the total', () => {
  const browser = new FakeBrowser();
  browser.goto('/login');
  browser.fill('#login-email', 'shopper@example.test');
  browser.fill('#login-password', 'correct-horse');
  browser.click('#login-submit');
  browser.click('[data-add="sku-tea"]');
  browser.click('[data-add="sku-kettle"]');
  browser.click('#go-to-cart');
  browser.click('[data-remove="sku-kettle"]');
  assert.equal(browser.text('#cart-total'), '4.50');
  assert.equal(browser.text('#cart-count'), '1');
});

test('checkout shows an order number', () => {
  const browser = new FakeBrowser();
  browser.goto('/login');
  browser.fill('#login-email', 'shopper@example.test');
  browser.fill('#login-password', 'correct-horse');
  browser.click('#login-submit');
  browser.click('[data-add="sku-mug"]');
  browser.click('#go-to-cart');
  browser.click('#checkout');
  assert.equal(browser.url(), '/confirmation');
  assert.match(browser.text('#order-number'), /^ORD-\d+$/);
});

test('wrong password keeps the shopper on the sign-in page', () => {
  const browser = new FakeBrowser();
  browser.goto('/login');
  browser.fill('#login-email', 'shopper@example.test');
  browser.fill('#login-password', 'wrong');
  browser.click('#login-submit');
  assert.equal(browser.url(), '/login');
  assert.equal(browser.text('#login-error'), 'Invalid email or password');
});
