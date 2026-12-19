# Product wants CI to fail when checkout's cold start goes over 800 ms

## Problem Description

After the November incident (checkout timing out for the first shoppers every
morning), product asked for an automated gate: if the checkout API's cold
start goes over 800 ms, CI must go red. A colleague started on it in
`tests/integration/cold-start.test.js` but says it "fails every time locally,
somewhere between 6 and 9 seconds", so he set the threshold to 10 s for now
and opened a draft PR.

Our pipeline today: pull requests build and run `tests/integration` against
`sam local start-api`; merges to `main` deploy the `staging` stack with
`sam deploy --config-env staging`.

## Output Specification

- Replace the draft with a gate that actually enforces the 800 ms budget.
  Put test code under `tests/`, change `.github/workflows/ci.yml` as needed,
  and add any helper scripts.
- Write `tests/COLD_START.md` explaining what the gate measures, where it runs,
  and how a failure should be read.

## Input Files

Extract the following files before beginning.

=============== FILE: template.yaml ===============
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Parameters:
  Stage: { Type: String, Default: dev }
Resources:
  CheckoutFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub checkout-${Stage}
      CodeUri: src/
      Handler: checkout.handler
      Runtime: nodejs22.x
      MemorySize: 512
      Timeout: 10
      AutoPublishAlias: live
      Events:
        Api:
          Type: Api
          Properties: { Path: /checkout, Method: POST }

=============== FILE: tests/integration/checkout.test.js ===============
const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.API_URL ?? 'http://127.0.0.1:3000';

test('checkout accepts a valid cart', async () => {
  const res = await fetch(`${BASE}/checkout`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cartId: 'c-1', items: [{ sku: 'KB-104', qty: 1 }] }),
  });
  assert.equal(res.status, 200);
});

=============== FILE: tests/integration/cold-start.test.js ===============
const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.API_URL ?? 'http://127.0.0.1:3000';
const BUDGET_MS = 10_000; // TODO product wants 800

test('first checkout request is within the cold-start budget', async () => {
  const start = performance.now();
  const res = await fetch(`${BASE}/checkout`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cartId: 'cold', items: [] }),
  });
  const elapsed = performance.now() - start;
  assert.equal(res.status, 200);
  assert.ok(elapsed < BUDGET_MS, `cold start took ${Math.round(elapsed)} ms`);
});

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  local:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: '22' }
      - uses: aws-actions/setup-sam@v2
      - run: sam build
      - run: sam local start-api --port 3000 &
      - run: npx wait-on -t 120000 tcp:127.0.0.1:3000
      - run: node --test tests/integration
  deploy-staging:
    if: github.ref == 'refs/heads/main'
    needs: local
    runs-on: ubuntu-latest
    permissions: { id-token: write, contents: read }
    steps:
      - uses: actions/checkout@v5
      - uses: aws-actions/setup-sam@v2
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ secrets.STAGING_DEPLOY_ROLE }}
          aws-region: eu-west-1
      - run: sam build
      - run: sam deploy --config-env staging --no-confirm-changeset
