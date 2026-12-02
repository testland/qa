'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseLcov } = require('../lib/lcov');

test('reads counters per source file', () => {
  const files = parseLcov('SF:src/a.js\nLF:10\nLH:7\nBRF:4\nBRH:2\nend_of_record\n');
  assert.deepEqual(files, [{ path: 'src/a.js', lf: 10, lh: 7, brf: 4, brh: 2 }]);
});
