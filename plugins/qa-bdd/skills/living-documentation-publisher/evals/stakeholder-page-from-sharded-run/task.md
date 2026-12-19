# Publish the acceptance scenarios page from the sharded CI run

## Problem Description

Our product owner and the finance stakeholders want a URL where they can read
the checkout service's acceptance scenarios and their current status, instead of
the Confluence pages that keep going stale.

The scenarios already run with cucumber-js in `.github/workflows/acceptance.yml`.
The run takes about 24 minutes in one job, so last month we split it into three
shards; each shard writes Cucumber JSON and uploads it as an artifact. Someone has
also written `scripts/generate-report.mjs`, which renders every Cucumber JSON
file under `reports/` into an HTML site under `site/`. Nothing publishes it yet.

The repository has GitHub Pages enabled with "GitHub Actions" as the source.

## Output Specification

- Extend `.github/workflows/acceptance.yml` so that each push to `main` publishes
  the page to GitHub Pages, built from that run's results.
- Pull requests keep running the shards as they do now and publish nothing.
- Do not change the feature files or `scripts/generate-report.mjs`.
- Deliver the final content of every file you change.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/acceptance.yml ===============
name: acceptance

on:
  pull_request:
  push:
    branches: [main]

jobs:
  shard:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: [1, 2, 3]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - name: Run shard
        run: >-
          npx cucumber-js
          --shard ${{ matrix.shard }}/3
          --tags "not @wip"
          --format json:reports/cucumber.json
      - name: Upload results
        if: always()
        uses: actions/upload-artifact@v7
        with:
          name: cucumber-json-${{ matrix.shard }}
          path: reports/cucumber.json

=============== FILE: scripts/generate-report.mjs ===============
import { generate } from 'multiple-cucumber-html-reporter';

await generate({
  jsonDir: './reports/',
  reportPath: './site/',
  reportName: 'Checkout service - acceptance scenarios',
  pageTitle: 'Checkout acceptance status',
  displayDuration: true,
  metadata: { device: 'CI runner', platform: { name: 'ubuntu' } },
});

=============== FILE: package.json ===============
{
  "name": "checkout-acceptance",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "cucumber-js",
    "report": "node scripts/generate-report.mjs"
  },
  "devDependencies": {
    "@cucumber/cucumber": "^12.2.0",
    "multiple-cucumber-html-reporter": "^4.7.1"
  }
}

=============== FILE: features/refunds.feature ===============
@refunds
Feature: Refunds

  Scenario: A partial refund goes back to the card
    Given a captured payment of £80.00
    When £30.00 is refunded
    Then the card is credited £30.00

  @wip
  Scenario: Refunds above £500 need approval
    Given a captured payment of £900.00
    When £600.00 is refunded
    Then the refund waits for approval

=============== FILE: features/payments.feature ===============
@payments
Feature: Card payments

  Scenario: A valid card is charged
    Given a basket worth £42.00
    When the customer pays with a valid card
    Then the card is charged £42.00

  Scenario: A declined card creates no order
    Given a basket worth £42.00
    When the customer pays with a declined card
    Then no order is created
