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
