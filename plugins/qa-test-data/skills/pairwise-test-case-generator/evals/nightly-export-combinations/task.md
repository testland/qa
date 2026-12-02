# Nightly export suite runs three combinations and keeps missing bugs

## Problem Description

The nightly export suite in `e2e/exports.nightly.test.js` runs three
hand-picked parameter combinations against staging. Exports have five
parameters (see `docs/export-api.md`), and the bugs we shipped this year were
all in combinations those three never touch: the latest was `json` + `gzip`
with a `quarter` range in `Asia/Kolkata`, which cut off the last day of the
quarter.

We can't run everything. Each export is a real job on the shared staging
exporter and takes about 35 seconds, and the nightly slot is 25 minutes
including setup, so plan on at most 40 exports a night. The API also refuses
some combinations outright, listed in the doc.

I want the three hand-picked cases replaced with combination coverage that is
systematic and fits the slot, and I want to be able to see what it covers.

## Output Specification

1. Update `e2e/exports.nightly.test.js` to run the new set of combinations.
   Each test's name must identify every parameter value it uses.
2. Put any supporting files you add under `e2e/`.
3. Add `e2e/README.md` explaining how the combination list is produced, how
   to change it when the API gains a parameter value, how many exports a run
   makes, and what the set does and does not cover.
4. `npm test` must still pass locally (the staging cases skip without
   `STAGING_URL`).

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "reports-exporter",
  "version": "6.3.2",
  "private": true,
  "scripts": {
    "test": "node --test",
    "e2e:nightly": "node --test e2e/"
  }
}

=============== FILE: docs/export-api.md ===============
# POST /exports

Starts an export job and returns the file when it finishes.

| parameter   | values                                                  |
|-------------|---------------------------------------------------------|
| format      | csv, xlsx, json, parquet                                |
| compression | none, gzip, zip                                         |
| range       | day, week, month, quarter                               |
| timezone    | UTC, America/New_York, Asia/Kolkata, Pacific/Chatham    |
| columns     | default, all, custom                                    |

`range` boundaries are computed in `timezone`, so the same range can cover
different rows in different zones.

## Combinations the API refuses (422 EXPORT_OPTIONS_UNSUPPORTED)

- `xlsx` is already a zip container: compression must be `none`.
- `parquet` supports compression `none` or `gzip` only.
- `parquet` has a fixed schema: `columns` must be `default` or `all`.

=============== FILE: e2e/helpers.js ===============
'use strict';

// Thin client for the staging exporter. Each call starts a real export job
// and waits for it; a job takes roughly 35 seconds end to end.
async function runExport(params) {
  const base = process.env.STAGING_URL;
  const res = await fetch(`${base}/exports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.STAGING_TOKEN}` },
    body: JSON.stringify(params),
  });
  return { status: res.status, body: Buffer.from(await res.arrayBuffer()) };
}

// Decodes the file and compares its rows with the reference query for the
// same range and timezone. Throws with a diff on mismatch.
async function assertExportMatches(params, file) {
  const { verify } = require('./verify');
  await verify(params, file);
}

module.exports = { runExport, assertExportMatches };

=============== FILE: e2e/exports.nightly.test.js ===============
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

=============== FILE: .github/workflows/nightly-exports.yml ===============
name: nightly-exports
on:
  schedule:
    - cron: '30 2 * * *'
jobs:
  exports:
    runs-on: ubuntu-latest
    # The staging exporter is shared with the other nightlies; this slot is
    # all we get.
    timeout-minutes: 25
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm run e2e:nightly
        env:
          STAGING_URL: ${{ vars.STAGING_URL }}
          STAGING_TOKEN: ${{ secrets.STAGING_TOKEN }}
