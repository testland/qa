'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildStatement } = require('../src/statement');
const { fakes } = require('./fakes');

const account = {
  id: 'acc-5521',
  sections: ['summary', 'card-1', 'card-2', 'transfers', 'fees', 'notices'],
};

test('builds one page per section and stores the statement', async () => {
  const result = await buildStatement(account, fakes);
  assert.deepEqual(result, { key: 'statements/acc-5521.pdf', pages: 6 });
});
