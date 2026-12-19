'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const toxi = require('./toxi');
const { searchCatalog } = require('./client');

before(() => toxi.addToxic('catalog', { name: 'thin', type: 'bandwidth', attributes: { rate: 1 } }));
after(() => toxi.reset());

test('search works on a slow link', async () => {
  const res = await searchCatalog('trail shoe');
  assert.equal(res.status, 200);
  assert.ok(res.body.items.length > 0);
});
