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
