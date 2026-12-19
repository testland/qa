# Move the living-docs job onto the self-hosted docs runner

## Problem Description

The living-documentation job (`.github/workflows/living-docs.yml`) runs our
cucumber-js acceptance scenarios against the staging API every night and on each
push to `main`, renders them with `scripts/generate-report.mjs`, and publishes
the result to GitHub Pages for the product owner.

Staging is moving behind the corporate network next week, so the job has to run
on our self-hosted runner, which has the labels `self-hosted` and `docs-box`. On
that machine the workspace persists between runs. The scenarios read about 6 GB
of recorded staging fixtures from `.fixtures-cache/` (git-ignored), which take 40
minutes to download, so the box keeps them in the workspace and our other jobs
there check out with `clean: false` so the checkout does not wipe them. Do the
same here.

## Output Specification

- Update `.github/workflows/living-docs.yml` to run on the self-hosted runner as
  described, keeping the nightly and push-to-main triggers.
- Do not change `scripts/generate-report.mjs` or the feature files.
- Deliver the final content of every file you change.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/living-docs.yml ===============
name: living-docs

on:
  schedule:
    - cron: "30 2 * * *"
  push:
    branches: [main]

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  publish:
    runs-on: ubuntu-latest
    env:
      API_BASE_URL: https://staging-api.example.test
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - name: Run scenarios
        run: >-
          npx cucumber-js
          --tags "not @wip"
          --format json:reports/cucumber-$(date +%s).json
      - name: Render report
        run: node scripts/generate-report.mjs
      - uses: actions/upload-pages-artifact@v4
        with:
          path: site
      - uses: actions/deploy-pages@v4

=============== FILE: scripts/generate-report.mjs ===============
// Renders the Cucumber JSON in reports/ into a static site under site/:
// index.html plus one page per feature.
import { generate } from 'multiple-cucumber-html-reporter';

await generate({
  jsonDir: './reports/',
  reportPath: './site/',
  reportName: 'Checkout service - acceptance scenarios',
  displayDuration: true,
  metadata: { device: 'docs runner', platform: { name: 'linux' } },
});

=============== FILE: .gitignore ===============
node_modules/
.fixtures-cache/
reports/
site/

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
