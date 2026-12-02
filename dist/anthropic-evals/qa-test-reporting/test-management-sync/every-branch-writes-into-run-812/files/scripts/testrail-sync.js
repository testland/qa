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
