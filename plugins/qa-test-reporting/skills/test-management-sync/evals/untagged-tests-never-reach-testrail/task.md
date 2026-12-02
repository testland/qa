# Tests without a TestRail tag vanish from the nightly sync

## Problem Description

Our nightly CI pushes Jest results into TestRail (project 3, suite 12) with
`scripts/testrail-sync.js`. A test is linked to its TestRail case by a
`[C<id>]` tag in its name. About 60 of our ~700 tests have no tag - mostly ones
written in the last two quarters - and their results simply never appear in
TestRail. Nobody notices: last month a failing payment test went unseen in
TestRail for three weeks because it had no tag.

The case library in TestRail belongs to the QA team: they decide sections and
titles, write the steps, and review every case. Developers add the `[C<id>]`
tag once QA gives them a case.

Please make sure this gap can't go unnoticed again. `lib/` is our API wrapper
and JUnit parser and works; the sync itself is otherwise fine.

## Output Specification

1. Change `scripts/testrail-sync.js` (keep the exported `sync` function; you
   may change what it returns) and, if needed, `.github/workflows/nightly.yml`.
2. Extend `test/testrail-sync.test.js` with the fake client pattern already
   there. `npm test` must pass.

Do not change `lib/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "web-nightly",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: lib/junit.js ===============
'use strict';

const CASE = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
const attr = (s, k) => (new RegExp(`\\b${k}="([^"]*)"`).exec(s) || [])[1];

function parseJunit(xml) {
  const tests = [];
  for (const [, attrs, body = ''] of xml.matchAll(CASE)) {
    let status = 'passed';
    if (/<skipped\b/.test(body)) status = 'skipped';
    else if (/<(failure|error)\b/.test(body)) status = 'failed';
    tests.push({ name: attr(attrs, 'name'), classname: attr(attrs, 'classname'), status });
  }
  return tests;
}

module.exports = { parseJunit };

=============== FILE: lib/testrail-client.js ===============
'use strict';

function createClient({ host, user, apiKey }) {
  const auth = Buffer.from(`${user}:${apiKey}`).toString('base64');
  async function call(method, path, body) {
    const res = await fetch(`${host}/index.php?/api/v2/${path}`, {
      method,
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`TestRail ${method} ${path} -> ${res.status}`);
    return res.json();
  }
  return { get: (path) => call('GET', path), post: (path, body) => call('POST', path, body) };
}

module.exports = { createClient };

=============== FILE: scripts/testrail-sync.js ===============
'use strict';

const fs = require('node:fs');
const { parseJunit } = require('../lib/junit');
const { createClient } = require('../lib/testrail-client');

const STATUS = { passed: 1, failed: 5 };
const CASE_TAG = /\[C(\d+)\]/;

async function sync({ client, projectId, suiteId, runName, tests }) {
  const tagged = tests.filter((t) => CASE_TAG.test(t.name));
  const caseIds = [...new Set(tagged.map((t) => Number(CASE_TAG.exec(t.name)[1])))];
  const run = await client.post(`add_run/${projectId}`, {
    suite_id: suiteId,
    name: runName,
    include_all: false,
    case_ids: caseIds,
  });
  const results = tagged
    .filter((t) => t.status !== 'skipped')
    .map((t) => ({ case_id: Number(CASE_TAG.exec(t.name)[1]), status_id: STATUS[t.status] }));
  await client.post(`add_results_for_cases/${run.id}`, { results });
  return { runId: run.id, posted: results.length };
}

module.exports = { sync };

if (require.main === module) {
  const tests = parseJunit(fs.readFileSync(process.argv[2], 'utf8'));
  const client = createClient({
    host: process.env.TESTRAIL_HOST,
    user: process.env.TESTRAIL_USER,
    apiKey: process.env.TESTRAIL_API_KEY,
  });
  const runName = `nightly · ${(process.env.GITHUB_SHA || 'local').slice(0, 7)}`;
  sync({ client, projectId: 3, suiteId: 12, runName, tests })
    .then((r) => console.log(`posted ${r.posted} results to run ${r.runId}`))
    .catch((e) => { console.error(e.message); process.exit(1); });
}

=============== FILE: test/testrail-sync.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sync } = require('../scripts/testrail-sync');

function fakeClient() {
  const calls = [];
  return {
    calls,
    async get(path) { calls.push({ method: 'GET', path }); return []; },
    async post(path, body) { calls.push({ method: 'POST', path, body }); return { id: 77 }; },
  };
}

test('posts tagged results in one batch', async () => {
  const client = fakeClient();
  await sync({
    client, projectId: 3, suiteId: 12, runName: 'nightly · abc1234',
    tests: [
      { name: 'cart adds item [C101]', classname: 'cart', status: 'passed' },
      { name: 'cart applies promo [C102]', classname: 'cart', status: 'failed' },
    ],
  });
  const batch = client.calls.find((c) => c.path === 'add_results_for_cases/77');
  assert.equal(batch.body.results.length, 2);
});

=============== FILE: .github/workflows/nightly.yml ===============
name: nightly

on:
  schedule:
    - cron: '0 1 * * *'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - name: Tests
        run: npx jest --ci --reporters=default --reporters=jest-junit
        env:
          JEST_JUNIT_OUTPUT_FILE: reports/junit.xml
      - name: Sync to TestRail
        if: always()
        run: node scripts/testrail-sync.js reports/junit.xml
        env:
          TESTRAIL_HOST: ${{ secrets.TESTRAIL_HOST }}
          TESTRAIL_USER: ${{ secrets.TESTRAIL_USER }}
          TESTRAIL_API_KEY: ${{ secrets.TESTRAIL_API_KEY }}
