# Integration suite hangs for two minutes when something is stuck

## Problem Description

`statements-service` builds monthly PDF statements from SQS messages
(`template.yaml`). The integration tests drive the real handler code against
fakes that reproduce the downstream services' measured latencies, so they
tell us how the function behaves, not just whether it returns.

Last quarter the statements test started timing out, so someone raised the
timeout for the whole suite to two minutes (`package.json`). Now any stuck
test holds CI for two minutes before failing, and the integration job is the
slowest thing in the pipeline.

## Output Specification

- Set the integration suite's timeouts properly and add a test that drives
  `handler` with an SQS event (the existing test only calls
  `buildStatement`).
- Change whatever the new timeouts turn up. Keep the fakes' latencies as they
  are: they are the downstream services' measured p50s.
- `npm test` must pass when you finish.

## Input Files

Extract the following files before beginning.

=============== FILE: template.yaml ===============
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Resources:
  StatementFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: src/
      Handler: statement.handler
      Runtime: nodejs22.x
      MemorySize: 512
      Timeout: 6
      Events:
        Monthly:
          Type: SQS
          Properties:
            Queue: !GetAtt StatementQueue.Arn
            BatchSize: 1
  StatementQueue:
    Type: AWS::SQS::Queue
    Properties:
      VisibilityTimeout: 36

=============== FILE: package.json ===============
{
  "name": "statements-service",
  "version": "2.7.0",
  "private": true,
  "scripts": {
    "test": "node --test --test-timeout=120000 \"test/**/*.test.js\""
  }
}

=============== FILE: src/statement.js ===============
'use strict';

const defaultDeps = {
  renderPage: require('./pdf-client').renderPage,
  store: require('./store').store,
};

async function buildStatement(account, deps = defaultDeps) {
  const pages = [];
  for (const section of account.sections) {
    pages.push(await deps.renderPage(account.id, section));
  }
  return deps.store(account.id, pages);
}

async function handler(event, context, deps = defaultDeps) {
  for (const record of event.Records) {
    await buildStatement(JSON.parse(record.body), deps);
  }
}

module.exports = { buildStatement, handler };

=============== FILE: src/pdf-client.js ===============
'use strict';

// Calls the internal PDF render service (one page per call).
async function renderPage(accountId, section) {
  const res = await fetch(`${process.env.RENDER_URL}/render`, {
    method: 'POST',
    body: JSON.stringify({ accountId, section }),
  });
  return Buffer.from(await res.arrayBuffer());
}

module.exports = { renderPage };

=============== FILE: src/store.js ===============
'use strict';

async function store(accountId, pages) {
  // S3 upload in production; see infra/README.
  return { key: `statements/${accountId}.pdf`, pages: pages.length };
}

module.exports = { store };

=============== FILE: test/fakes.js ===============
'use strict';

const RENDER_P50_MS = 1200; // render service, measured 2026-11
const STORE_P50_MS = 150; // S3 put, measured 2026-11

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const fakes = {
  async renderPage(accountId, section) {
    await sleep(RENDER_P50_MS);
    return Buffer.from(`${accountId}:${section}`);
  },
  async store(accountId, pages) {
    await sleep(STORE_P50_MS);
    return { key: `statements/${accountId}.pdf`, pages: pages.length };
  },
};

module.exports = { fakes, RENDER_P50_MS, STORE_P50_MS };

=============== FILE: test/statement.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildStatement } = require('../src/statement');
const { fakes } = require('./fakes');

const account = {
  id: 'acc-5521',
  sections: ['summary', 'card-1', 'card-2', 'transfers', 'fees', 'notices'],
};

test('builds one page per section and stores the statement', async () => {
  const result = await buildStatement(account, fakes);
  assert.deepEqual(result, { key: 'statements/acc-5521.pdf', pages: 6 });
});
