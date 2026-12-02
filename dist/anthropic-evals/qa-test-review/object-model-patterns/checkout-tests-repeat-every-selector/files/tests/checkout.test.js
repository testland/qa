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
