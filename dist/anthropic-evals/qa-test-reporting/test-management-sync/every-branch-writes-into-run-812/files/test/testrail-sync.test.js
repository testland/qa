'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { toResults } = require('../scripts/testrail-sync');

test('maps tagged tests to TestRail results', () => {
  const results = toResults([
    { name: 'cart adds item [C101]', status: 'passed' },
    { name: 'cart applies promo [C102]', status: 'failed' },
    { name: 'export pdf [C103]', status: 'skipped' },
  ]);
  assert.deepEqual(results, [
    { case_id: 101, status_id: 1 },
    { case_id: 102, status_id: 5 },
  ]);
});
