# Scorecard and 1:1 feedback for a new hire's first test file

## Problem Description

Our newest engineer's first substantial test file, `test/invoice-repo.test.js`,
merged on Monday. I'm their onboarding buddy and we have a 1:1 on Thursday.
They asked for honest feedback on how they write tests, so I want to go through
it with them using the scorecard the team adopted last quarter
(`docs/test-scorecard.md`).

The tests run against a real Postgres schema through the shared helper in
`test/helpers/test-db.js`. We don't have a database in this environment, so
you can't run them here.

## Output Specification

Write `feedback/invoice-repo-scorecard.md`: the scores for the file against our
scorecard, the file's overall score, and the written feedback I'll walk
through with them on Thursday.

Do not change anything under `test/` or `docs/`.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/test-scorecard.md ===============
# Test scorecard

We score test files 1 to 5 on six axes when coaching. The file score is the
average of the axis scores. Scores go in the coaching thread, not the PR review.

| Axis | 5 | 3 | 1 |
|---|---|---|---|
| AAA phase separation | Phases visually separated, exactly one Act | One Act, but arrange lines appear after it | No phase boundary: actions and checks interleaved |
| Single responsibility | One logical assertion target | Two unrelated targets in one test | Walks a workflow, verifying each stage |
| Naming | Subject, scenario and expected outcome | Subject plus a vague verb ("works") | No subject: "works", "test 1" |
| Fixture coupling | Built inline in the test | Cross-file factory producing fresh instances | Cross-file global fixture shared by unrelated suites |
| Magic literals | Every literal in the cause-effect chain named | Unnamed but obviously related | Same literals copy-pasted across tests |
| Setup time | Under 100 ms, in-memory | 1 to 5 s, touches a real dependency | Over 5 s, mitigated by a shared mutable fixture |

=============== FILE: test/helpers/test-db.js ===============
'use strict';

const { Client } = require('pg');
const { runMigrations } = require('../../db/migrate');

// Creates a throwaway schema, migrates it, and hands back a client bound to it.
async function openTestDb() {
  const client = new Client({ connectionString: process.env.TEST_DATABASE_URL });
  await client.connect();
  const schema = `t_${process.pid}_${Date.now()}`;
  await client.query(`CREATE SCHEMA ${schema}`);
  await client.query(`SET search_path TO ${schema}`);
  await runMigrations(client);
  client.drop = async () => {
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
    await client.end();
  };
  return client;
}

module.exports = { openTestDb };

=============== FILE: test/invoice-repo.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { openTestDb } = require('./helpers/test-db');
const { InvoiceRepo } = require('../src/invoice-repo');

let db;
let repo;

test.beforeEach(async () => {
  db = await openTestDb();
  repo = new InvoiceRepo(db);
});

test.afterEach(async () => {
  await db.drop();
});

test('save 1', async () => {
  const id = await repo.create({ customer: 'ACME-17', currency: 'EUR' });

  await repo.addLine(id, { description: 'Widget', quantity: 3, unitPrice: 12.5 });

  const invoice = await repo.get(id);
  assert.equal(invoice.lines.length, 1);
  assert.equal(invoice.lines[0].amount, 37.5);
  assert.equal(invoice.subtotal, 37.5);
});

test('save 2', async () => {
  const id = await repo.create({ customer: 'ACME-17', currency: 'EUR' });
  await repo.addLine(id, { description: 'Widget', quantity: 3, unitPrice: 12.5 });
  await repo.addLine(id, { description: 'Gadget', quantity: 1, unitPrice: 9.99 });
  await repo.applyDiscount(id, 0.1);
  assert.equal((await repo.get(id)).total, 42.74);
  await repo.finalize(id);
  assert.equal((await repo.get(id)).status, 'final');
  await assert.rejects(
    repo.addLine(id, { description: 'Late fee', quantity: 1, unitPrice: 5 }),
    /finalized/,
  );
});

test('applyDiscount caps the rate at 50 percent', async () => {
  const quantity = 3;
  const unitPrice = 12.5;
  const id = await repo.create({ customer: 'ACME-17', currency: 'EUR' });
  await repo.addLine(id, { description: 'Widget', quantity, unitPrice });

  await repo.applyDiscount(id, 0.8);

  const invoice = await repo.get(id);
  assert.equal(invoice.total, quantity * unitPrice * 0.5);
});
