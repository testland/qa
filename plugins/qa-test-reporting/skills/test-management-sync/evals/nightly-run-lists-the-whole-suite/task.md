# Nightly TestRail run shows 3,900 tests and almost all of them are Untested

## Problem Description

Since we switched on the TestRail sync for the nightly Jest run, every nightly
run in TestRail (project 3, suite 12 "Web regression") has about 3,900 tests in
it, and all but a few dozen sit at Untested. The release manager reads the
run's progress bar to decide whether nightly regression is done, and it never
gets past 2%. The QA lead also can't tell from the run which cases automation
actually covers versus which are still manual-only - the manual testers run
those cases in their own runs.

The sync is `scripts/testrail-sync.js`, a first draft one of us wrote. It reads
the Jest JUnit report, finds the `[C<id>]` tag in each test name and pushes the
results. `lib/testrail-client.js` is our thin API wrapper and works fine.
A trimmed copy of last night's report is in `reports/junit.xml`.

We want each nightly run to be a useful record of what automation did that
night. Also: some tests don't carry a case tag yet, and we keep finding out
about them by accident.

## Output Specification

1. Fix `scripts/testrail-sync.js` (keep the exported `sync` function and its
   arguments; you may change what it does and what it returns).
2. Extend `test/testrail-sync.test.js` so it pins down the behaviour you fixed,
   using the fake client pattern already there.

`npm test` must pass. Do not change `lib/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "web-regression-sync",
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
    const message = (/<(?:failure|error)\b[^>]*message="([^"]*)"/.exec(body) || [])[1] || '';
    tests.push({ name: attr(attrs, 'name'), time: Number(attr(attrs, 'time') || 0), status, message });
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
  const run = await client.post(`add_run/${projectId}`, { suite_id: suiteId, name: runName });
  for (const t of tests) {
    const m = CASE_TAG.exec(t.name);
    if (!m || t.status === 'skipped') continue;
    await client.post(`add_result_for_case/${run.id}/${m[1]}`, {
      status_id: STATUS[t.status],
      comment: t.message,
      elapsed: `${Math.max(1, Math.round(t.time))}s`,
    });
  }
  return run.id;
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
    .then((id) => console.log(`TestRail run ${id}`))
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
    async post(path, body) { calls.push({ method: 'POST', path, body }); return { id: 901 }; },
  };
}

test('opens a run in the right project and suite', async () => {
  const client = fakeClient();
  const tests = [{ name: 'cart adds item [C101]', status: 'passed', time: 1.2, message: '' }];
  await sync({ client, projectId: 3, suiteId: 12, runName: 'nightly · abc1234', tests });
  assert.equal(client.calls[0].path, 'add_run/3');
  assert.equal(client.calls[0].body.suite_id, 12);
  assert.equal(client.calls[0].body.name, 'nightly · abc1234');
});

=============== FILE: reports/junit.xml ===============
<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="jest tests" tests="8" failures="2" errors="0" time="41.2">
  <testsuite name="checkout" tests="3" failures="1" skipped="0" time="18.4">
    <testcase classname="checkout" name="checkout adds item to cart [C101]" time="4.1"/>
    <testcase classname="checkout" name="checkout applies promo code [C102]" time="6.9">
      <failure message="expected 1710 to equal 1800">AssertionError: expected 1710 to equal 1800</failure>
    </testcase>
    <testcase classname="checkout" name="checkout rejects expired card [C103]" time="7.4"/>
  </testsuite>
  <testsuite name="profile" tests="3" failures="1" skipped="1" time="14.0">
    <testcase classname="profile" name="profile updates email [C210]" time="3.3"/>
    <testcase classname="profile" name="profile rejects weak password [C211]" time="5.2">
      <failure message="expected status 422 but got 200">AssertionError: expected status 422 but got 200</failure>
    </testcase>
    <testcase classname="profile" name="profile exports personal data [C212]" time="0">
      <skipped/>
    </testcase>
  </testsuite>
  <testsuite name="search" tests="2" failures="0" skipped="0" time="8.8">
    <testcase classname="search" name="search handles an empty query" time="2.0"/>
    <testcase classname="search" name="search ranks exact match first [C305]" time="6.8"/>
  </testsuite>
</testsuites>
