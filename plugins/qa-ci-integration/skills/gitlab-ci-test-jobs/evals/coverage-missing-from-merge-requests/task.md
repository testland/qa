# Merge requests show no coverage at all

## Problem Description

`pricing-api` is a Node service with Jest. Our merge requests say nothing about
coverage: no percentage in the MR widget, and no covered/uncovered markers on the
changed lines in the diff. Reviewers want both. Today the only coverage output is
the text table at the end of the `unit` job log and an HTML report kept as a job
artifact.

Reviewers also complain that the HTML report is "never there when you need it".
The unit job fails when Jest's coverage threshold is missed, and that is exactly
the pipeline where people go looking for the report.

The tail of a recent `unit` job log is attached so you can see what Jest prints.
This repo is on GitLab.com.

## Output Specification

- Update `.gitlab-ci.yml` and `jest.config.js` so merge requests show the coverage
  percentage and the per-line coverage in the diff, and so the HTML report can be
  downloaded from the unit job whatever its result.
- Give the final version of both files.
- Do not change the coverage thresholds or the tests.

## Input Files

Extract the following files before beginning.

=============== FILE: .gitlab-ci.yml ===============
stages:
  - lint
  - test

default:
  image: node:22.11-bookworm

variables:
  npm_config_cache: "$CI_PROJECT_DIR/.npm"

cache:
  key:
    files:
      - package-lock.json
  paths:
    - .npm/

lint:
  stage: lint
  script:
    - npm ci --prefer-offline
    - npm run lint

unit:
  stage: test
  script:
    - npm ci --prefer-offline
    - npx jest --ci --coverage
  artifacts:
    paths:
      - coverage/lcov-report/
    reports:
      junit: reports/junit.xml
    expire_in: 14 days

=============== FILE: jest.config.js ===============
module.exports = {
  testEnvironment: 'node',
  collectCoverageFrom: ['src/**/*.js'],
  coverageReporters: ['text', 'lcov'],
  coverageThreshold: {
    global: { lines: 80, branches: 70 },
  },
  reporters: [
    'default',
    ['jest-junit', { outputDirectory: 'reports', outputName: 'junit.xml' }],
  ],
};

=============== FILE: package.json ===============
{
  "name": "pricing-api",
  "version": "3.8.0",
  "private": true,
  "scripts": {
    "lint": "eslint src test",
    "test": "jest"
  },
  "devDependencies": {
    "eslint": "^9.14.0",
    "jest": "^29.7.0",
    "jest-junit": "^16.0.0"
  }
}

=============== FILE: ci/unit-job-tail.log ===============
$ npx jest --ci --coverage
PASS test/cart.test.js
PASS test/price.test.js
PASS test/refund.test.js
-------------|---------|----------|---------|---------|-------------------
File         | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------|---------|----------|---------|---------|-------------------
All files    |   81.73 |    68.42 |   86.36 |   82.05 |
 cart.js     |    93.1 |    83.33 |     100 |   92.85 | 41,57
 price.js    |   88.46 |       75 |     100 |      88 | 19,33-35
 refund.js   |   52.17 |    36.36 |   57.14 |   54.54 | 12-18,27,40-44
-------------|---------|----------|---------|---------|-------------------
Jest: "global" coverage threshold for branches (70%) not met: 68.42%
Test Suites: 3 passed, 3 total
Tests:       41 passed, 41 total
ERROR: Job failed: exit code 1
