# Pen-test finding PT-14: prove the exports endpoint refuses anonymous calls

## Problem Description

The pen-test report found that `GET /api/exports/{tenant}` on a staging slot
answered without a function key. The cause was a slot misconfiguration that
ops have fixed, but security now wants a regression check in our pipeline:
an anonymous request to `/api/exports/{tenant}` must be refused, while
`/api/health` (used by the load balancer probe) must stay open.

Our smoke stage already runs the function app on the CI runner with Core Tools
and hits it over HTTP (`test/smoke.test.js`, run by
`.github/workflows/smoke.yml`). Security asked for the check to live there so
it runs against the real Functions host, not a mock.

## Output Specification

- Add the check to the smoke stage: `test/smoke.test.js` and
  `.github/workflows/smoke.yml`, plus anything else it needs.
- The existing smoke coverage of the export route's content must not be lost;
  move it wherever it fits if the smoke test can no longer do it anonymously.
- Do not change `authLevel` on either function.
- Explain in your answer why the check will fail if the bug comes back.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "tenant-exports",
  "version": "2.3.1",
  "private": true,
  "main": "src/functions/*.js",
  "scripts": {
    "start": "func start",
    "test": "node --test test/unit",
    "test:smoke": "node --test test/smoke.test.js"
  },
  "dependencies": {
    "@azure/functions": "^4.6.0"
  }
}

=============== FILE: host.json ===============
{
  "version": "2.0",
  "extensionBundle": {
    "id": "Microsoft.Azure.Functions.ExtensionBundle",
    "version": "[4.*, 5.0.0)"
  }
}

=============== FILE: src/functions/exports.js ===============
const { app } = require('@azure/functions');
const { buildExport } = require('../lib/export');

app.http('exports', {
  methods: ['GET'],
  authLevel: 'function',
  route: 'exports/{tenant}',
  handler: async (request, context) => {
    const tenant = request.params.tenant;
    context.log(`export requested for ${tenant}`);
    return { status: 200, jsonBody: await buildExport(tenant) };
  },
});

=============== FILE: src/functions/health.js ===============
const { app } = require('@azure/functions');

app.http('health', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'health',
  handler: async () => ({ status: 200, jsonBody: { ok: true } }),
});

=============== FILE: src/lib/export.js ===============
async function buildExport(tenant) {
  return { tenant, generatedAt: new Date(0).toISOString(), rows: [] };
}

module.exports = { buildExport };

=============== FILE: local.settings.example.json ===============
{
  "IsEncrypted": false,
  "Values": {
    "FUNCTIONS_WORKER_RUNTIME": "node",
    "AzureWebJobsStorage": ""
  }
}

=============== FILE: .gitignore ===============
node_modules/
local.settings.json

=============== FILE: test/smoke.test.js ===============
const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.FUNC_BASE_URL ?? 'http://localhost:7071';

test('health probe is open', async () => {
  const res = await fetch(`${BASE}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('export route renders a tenant export', async () => {
  const res = await fetch(`${BASE}/api/exports/acme`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).tenant, 'acme');
});

=============== FILE: .github/workflows/smoke.yml ===============
name: smoke
on: [pull_request]
jobs:
  smoke:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: '22' }
      - run: npm ci
      - run: npm i -g azure-functions-core-tools@4 --unsafe-perm true
      - run: cp local.settings.example.json local.settings.json
      - run: func start --port 7071 > func.log 2>&1 &
      - run: npx wait-on -t 60000 http-get://localhost:7071/api/health
      - run: npm run test:smoke
      - if: failure()
        run: cat func.log
