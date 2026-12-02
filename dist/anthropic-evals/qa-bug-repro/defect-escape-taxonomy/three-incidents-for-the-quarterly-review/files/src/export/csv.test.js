'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { toCsv } = require('./csv');

const columns = ['name', 'owner', 'budget'];

test('writes a header and one line per project', () => {
  const csv = toCsv([{ name: 'Apollo', owner: 'ops', budget: 1200 }], columns);
  assert.equal(csv, 'name,owner,budget\r\nApollo,ops,1200\r\n');
});

test('writes an empty cell for a missing value', () => {
  const csv = toCsv([{ name: 'Hermes', owner: null, budget: 0 }], columns);
  assert.equal(csv, 'name,owner,budget\r\nHermes,,0\r\n');
});
