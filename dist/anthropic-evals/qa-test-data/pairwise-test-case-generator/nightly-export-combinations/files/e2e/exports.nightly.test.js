'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runExport, assertExportMatches } = require('./helpers');

const skip = !process.env.STAGING_URL && 'STAGING_URL not set';

const CASES = [
  { format: 'csv', compression: 'none', range: 'day', timezone: 'UTC', columns: 'default' },
  { format: 'xlsx', compression: 'none', range: 'month', timezone: 'America/New_York', columns: 'all' },
  { format: 'json', compression: 'gzip', range: 'week', timezone: 'UTC', columns: 'custom' },
];

for (const params of CASES) {
  test(`export ${params.format}/${params.compression}/${params.range}`, { skip }, async () => {
    const res = await runExport(params);
    assert.equal(res.status, 200);
    await assertExportMatches(params, res.body);
  });
}
