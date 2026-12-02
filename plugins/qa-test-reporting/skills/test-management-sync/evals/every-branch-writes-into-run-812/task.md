# Release sign-off can't tell which build a TestRail result came from

## Problem Description

Every CI build - pull requests and pushes to `main` alike - pushes its Jest
results into one long-lived TestRail run, R812 "Regression - current", whose ID
sits in the repository variable `TESTRAIL_RUN_ID`. Release management signs off
from TestRail, and they've stopped trusting it:

- a feature branch's red result overwrites `main`'s green one for the same case
  and nobody can tell which commit produced what is on screen;
- R812 has accumulated eleven months of results and takes ages to open.

What release management wants: every build gets its own record in TestRail, so
any result can be traced to a branch and commit, and the records of `main`
builds are what they sign off from. We also re-run pull-request builds a lot
after fixing a flaky test; a re-run's results should land in that build's
existing record rather than starting another one.

The project is TestRail project 3, suite 12; credentials are already in the
repository secrets used below. `lib/` is our API wrapper and JUnit parser and
works.

## Output Specification

1. Change `scripts/testrail-sync.js` so it implements the above. It may read
   anything it needs from the GitHub Actions environment.
2. Change `.github/workflows/ci.yml` accordingly.
3. Extend `test/testrail-sync.test.js` (fake client pattern) to cover the new
   behaviour. `npm test` must pass.

Do not change `lib/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "web-ci",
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
    tests.push({ name: attr(attrs, 'name'), status });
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

function toResults(tests) {
  return tests
    .filter((t) => t.status !== 'skipped' && CASE_TAG.test(t.name))
    .map((t) => ({ case_id: Number(CASE_TAG.exec(t.name)[1]), status_id: STATUS[t.status] }));
}

async function sync({ client, runId, tests }) {
  const results = toResults(tests);
  await client.post(`add_results_for_cases/${runId}`, { results });
  return { runId, posted: results.length };
}

module.exports = { sync, toResults };

if (require.main === module) {
  const tests = parseJunit(fs.readFileSync(process.argv[2], 'utf8'));
  const client = createClient({
    host: process.env.TESTRAIL_HOST,
    user: process.env.TESTRAIL_USER,
    apiKey: process.env.TESTRAIL_API_KEY,
  });
  sync({ client, runId: Number(process.env.TESTRAIL_RUN_ID), tests })
    .then((r) => console.log(`posted ${r.posted} results to run ${r.runId}`))
    .catch((e) => { console.error(e.message); process.exit(1); });
}

=============== FILE: test/testrail-sync.test.js ===============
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

=============== FILE: .github/workflows/ci.yml ===============
name: ci

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - name: Unit and integration tests
        run: npx jest --ci --reporters=default --reporters=jest-junit
        env:
          JEST_JUNIT_OUTPUT_FILE: reports/junit.xml
      - name: Sync results to TestRail
        run: node scripts/testrail-sync.js reports/junit.xml
        env:
          TESTRAIL_HOST: ${{ secrets.TESTRAIL_HOST }}
          TESTRAIL_USER: ${{ secrets.TESTRAIL_USER }}
          TESTRAIL_API_KEY: ${{ secrets.TESTRAIL_API_KEY }}
          TESTRAIL_RUN_ID: ${{ vars.TESTRAIL_RUN_ID }}
