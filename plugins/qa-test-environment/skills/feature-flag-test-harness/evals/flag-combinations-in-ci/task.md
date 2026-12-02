# Run the suite for every flag combination in CI

## Problem Description

CI currently runs the test suite once, with a hand-picked set of flag values
pasted into `.github/workflows/flags.yml`. That set is not what production
runs and it misses most of what we ship behind flags.

We already have the two pieces we need: `scripts/flag-combos.mjs` prints the
combinations we agreed to test (`node scripts/flag-combos.mjs
tests/flag-matrix.json`), and `test/harness/flags.js` pins the flags from
`FLAGS_JSON` so the suite never talks to the real flag service. `npm test`
writes a JUnit report to `reports/junit.xml`.

What is missing is the CI wiring. Each combination should run as its own job,
and on a PR the reviewer wants one place on the workflow run that lists every
combination with passed or failed and, for the failed ones, which tests
failed, without opening each job's log.

## Output Specification

- Rewrite `.github/workflows/flags.yml` to do the above. The list of
  combinations must come from the script at run time, not be copied into the
  workflow.
- Do not change `scripts/flag-combos.mjs`, `test/harness/flags.js` or
  `tests/flag-matrix.json`. You may add a small script for the summary if you
  want one.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/flags.yml ===============
name: flags
on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
        env:
          FLAGS_JSON: '{"new_checkout":true,"promo_codes":true,"ranking_experiment":"treatment_a","payments_enabled":true}'

=============== FILE: scripts/flag-combos.mjs ===============
// Prints the flag combinations to test: the production baseline first, then
// each non-production value on its own, then the declared interactions.
// Output: compact JSON array of {name, flags}.
import { readFileSync } from 'node:fs';

const matrix = JSON.parse(readFileSync(process.argv[2] ?? 'tests/flag-matrix.json', 'utf8'));
const flags = Object.entries(matrix.flags);
const baseline = Object.fromEntries(flags.map(([k, spec]) => [k, spec.production]));
const out = [{ name: 'baseline', flags: baseline }];
const seen = new Set([JSON.stringify(baseline)]);
const add = (name, overrides) => {
  const combo = { ...baseline, ...overrides };
  const key = JSON.stringify(combo);
  if (!seen.has(key)) { seen.add(key); out.push({ name, flags: combo }); }
};

for (const [k, spec] of flags) {
  for (const v of spec.values) if (v !== spec.production) add(`${k}=${v}`, { [k]: v });
}
for (const tuple of matrix.interactions ?? []) {
  const product = tuple.reduce((acc, k) => acc.flatMap((o) => matrix.flags[k].values.map((v) => ({ ...o, [k]: v }))), [{}]);
  for (const o of product) add(Object.entries(o).map(([k, v]) => `${k}=${v}`).join('+'), o);
}

process.stdout.write(JSON.stringify(out));

=============== FILE: tests/flag-matrix.json ===============
{
  "flags": {
    "new_checkout": { "values": [false, true], "production": false },
    "promo_codes": { "values": [false, true], "production": false },
    "ranking_experiment": { "values": ["control", "treatment_a", "treatment_b"], "production": "control" },
    "payments_enabled": { "values": [true, false], "production": true }
  },
  "interactions": [["new_checkout", "promo_codes"]]
}

=============== FILE: test/harness/flags.js ===============
'use strict';

const { OpenFeature, InMemoryProvider } = require('@openfeature/server-sdk');

// Pins every flag to the value in FLAGS_JSON for the whole test process.
async function pinFlagsFromEnv() {
  const flags = JSON.parse(process.env.FLAGS_JSON || '{}');
  await OpenFeature.setProviderAndWait(new InMemoryProvider(
    Object.fromEntries(Object.entries(flags).map(([key, value]) => [key, {
      variants: { pinned: value }, defaultVariant: 'pinned', disabled: false,
    }])),
  ));
}

module.exports = { pinFlagsFromEnv };

=============== FILE: package.json ===============
{
  "name": "checkout-web",
  "version": "6.2.0",
  "private": true,
  "scripts": {
    "test": "node --test --test-reporter=spec --test-reporter-destination=stdout --test-reporter=junit --test-reporter-destination=reports/junit.xml"
  },
  "dependencies": {
    "@openfeature/server-sdk": "1.20.2"
  }
}

