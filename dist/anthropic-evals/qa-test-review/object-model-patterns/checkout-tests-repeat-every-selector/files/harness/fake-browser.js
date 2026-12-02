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
