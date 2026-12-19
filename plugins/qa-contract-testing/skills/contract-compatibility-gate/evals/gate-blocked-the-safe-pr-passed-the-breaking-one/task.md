# The contract gate blocked a safe PR and passed the one that broke Northwind

## Problem Description

`scripts/contract-gate.mjs` has been the single deploy gate for invoices-api
for two weeks: it reads what can-i-deploy, oasdiff and graphql-inspector wrote
into the run's artifacts folder and prints one verdict. Two weeks, two bad
calls:

- #311 was blocked. It added `RefundIssued` to the `BillingEvent` union. The
  graph team says that is fine - their schema guidelines require every client
  to handle unknown union members, and they want to hear about such changes,
  not be stopped by them.
- #318 went through, and Northwind's invoice sync broke the same afternoon:
  `GET /v1/invoices/{invoiceId}` no longer answers 200.

Both runs' artifacts are attached, along with what the gate printed. The gate
was written in a hurry by someone who has since moved teams, and its tests
were written against hand-made inputs at the same time.

Please fix the gate so it makes the right call on both, and add regression
tests built from those two real runs.

## Output Specification

- Fix `scripts/contract-gate.mjs`. `node scripts/contract-gate.mjs artifacts/pr-318`
  must exit non-zero and `node scripts/contract-gate.mjs artifacts/pr-311` must
  exit zero, each printing its verdict.
- Add tests to `test/contract-gate.test.mjs` using the two runs' artifacts.
  `npm test` must pass; you may change the existing tests only where they
  encode the defects you fix, and say which and why.
- In your answer, list every defect you found and what each one did on #311
  and #318.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "invoices-api-gate",
  "version": "1.3.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: scripts/contract-gate.mjs ===============
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// oasdiff levels: 1 = ERR (most severe) ... 3 = INFO, like syslog priorities
const OASDIFF = { 1: 'blocker', 2: 'warn', 3: 'info' };

export function fromPact(stdout) {
  return /Computer says no/.test(stdout)
    ? [{ tool: 'pact', finding: 'can-i-deploy-no', severity: 'blocker', subject: 'invoices-api -> production' }]
    : [];
}

export function fromOasdiff(findings) {
  return findings.map((f) => ({ tool: 'oasdiff', finding: f.id, severity: OASDIFF[f.level], subject: `${f.operation} ${f.path}` }));
}

// graphql-inspector diff output: one change per line, prefixed with a status symbol.
export function fromGraphql(text) {
  return text.split('\n').filter((l) => /^\[log\] [✖⚠✔]/.test(l)).map((l) => ({
    tool: 'graphql-inspector', finding: l.slice(6, 7), severity: l.includes('✔') ? 'info' : 'blocker', subject: l.slice(9),
  }));
}

export function decide(records) {
  const blockers = records.filter((r) => r.severity === 'blocker');
  return { verdict: blockers.length ? 'no-go' : 'go', blockers, warnings: records.filter((r) => r.severity === 'warn') };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  const read = (f) => readFileSync(join(dir, f), 'utf8');
  const result = decide([
    ...fromPact(read('can-i-deploy.txt')),
    ...fromOasdiff(JSON.parse(read('oasdiff.json'))),
    ...fromGraphql(read('graphql-inspector.txt')),
  ]);
  console.log(`# Contract gate - verdict: ${result.verdict.toUpperCase()}`);
  for (const b of result.blockers) console.log(`- BLOCK ${b.tool} :: ${b.subject}`);
  process.exit(result.verdict === 'go' ? 0 : 1);
}

=============== FILE: test/contract-gate.test.mjs ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import { fromPact, fromOasdiff, fromGraphql, decide } from '../scripts/contract-gate.mjs';

test('can-i-deploy saying no blocks', () => {
  assert.equal(decide(fromPact('Computer says no ¯\\_(ツ)_/¯')).verdict, 'no-go');
});

test('an oasdiff level-1 finding blocks', () => {
  assert.equal(decide(fromOasdiff([{ id: 'x', level: 1, operation: 'GET', path: '/a' }])).verdict, 'no-go');
});

test('graphql additions do not block', () => {
  assert.equal(decide(fromGraphql("[log] ✔  Type 'Foo' was added")).verdict, 'go');
});

=============== FILE: artifacts/pr-311/can-i-deploy.exit ===============
0

=============== FILE: artifacts/pr-311/can-i-deploy.txt ===============
Computer says yes \o/

=============== FILE: artifacts/pr-311/oasdiff.json ===============
[]

=============== FILE: artifacts/pr-311/graphql-inspector.txt ===============
[log] 
Detected the following changes (2) between schemas:

[log] ⚠  Member 'RefundIssued' was added to Union type 'BillingEvent'
[log] ✔  Type 'RefundIssued' was added
[success] No breaking changes detected

=============== FILE: artifacts/pr-311/gate-output.txt ===============
# Contract gate - verdict: NO-GO
- BLOCK graphql-inspector :: Member 'RefundIssued' was added to Union type 'BillingEvent'

=============== FILE: artifacts/pr-318/can-i-deploy.exit ===============
1

=============== FILE: artifacts/pr-318/can-i-deploy.txt ===============
Error retrieving matrix. PactBroker::Client::Error - 502 Bad Gateway

=============== FILE: artifacts/pr-318/oasdiff.json ===============
[
  {
    "id": "response-success-status-removed",
    "level": 3,
    "operation": "GET",
    "path": "/v1/invoices/{invoiceId}",
    "text": "removed the success response with the status '200'"
  },
  {
    "id": "request-parameter-removed",
    "level": 2,
    "operation": "GET",
    "path": "/v1/invoices",
    "text": "removed the 'query' request parameter 'legacyFilter'"
  }
]

=============== FILE: artifacts/pr-318/graphql-inspector.txt ===============
[success] No changes detected

=============== FILE: artifacts/pr-318/gate-output.txt ===============
# Contract gate - verdict: GO

=============== FILE: .github/workflows/deploy.yml ===============
name: deploy
on:
  push:
    branches: [main]
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: mkdir -p artifacts/run
      - run: npx pact-broker can-i-deploy --pacticipant invoices-api --version "$GITHUB_SHA" --to-environment production > artifacts/run/can-i-deploy.txt 2>&1; echo $? > artifacts/run/can-i-deploy.exit
      - run: npx oasdiff breaking --format json specs/production.yaml spec/openapi.yaml > artifacts/run/oasdiff.json || true
      - run: npx @graphql-inspector/cli diff schema/production.graphql schema/schema.graphql > artifacts/run/graphql-inspector.txt 2>&1 || true
      - run: node scripts/contract-gate.mjs artifacts/run
  deploy:
    needs: gate
    runs-on: ubuntu-latest
    steps:
      - run: ./deploy.sh production
