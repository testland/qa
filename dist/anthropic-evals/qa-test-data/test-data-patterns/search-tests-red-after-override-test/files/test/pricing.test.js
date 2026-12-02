'use strict';

const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { applyOverride, cartTotal, byTag } = require('../src/pricing');
const { sharedCatalog } = require('./support/catalog');

const catalog = sharedCatalog();

describe('cart totals', () => {
  test('single line uses the catalog price', () => {
    assert.equal(cartTotal(catalog, [{ sku: 'KB-101', qty: 1 }]), 4999);
  });

  test('mixed lines add up', () => {
    assert.equal(cartTotal(catalog, [{ sku: 'MS-220', qty: 2 }, { sku: 'CB-010', qty: 3 }]), 6395);
  });
});

// Added yesterday with the price-override feature.
describe('price overrides', () => {
  test('applies the percentage and tags the product', () => {
    const keyboard = catalog.find((p) => p.sku === 'KB-101');
    applyOverride(keyboard, { percentOff: 20 });
    assert.equal(keyboard.price, 3999);
    assert.ok(keyboard.tags.includes('on-sale'));
  });
});

describe('search', () => {
  test('on-sale lists only the clearance mouse', () => {
    assert.deepEqual(byTag(catalog, 'on-sale').map((p) => p.sku), ['MS-220']);
  });

  test('peripherals bundle total', () => {
    assert.equal(cartTotal(catalog, byTag(catalog, 'peripherals').map((p) => ({ sku: p.sku, qty: 1 }))), 6998);
  });
});
