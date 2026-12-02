# Get the per-file coverage diff onto pull requests

## Problem Description

Last sprint we wrote `scripts/coverage-diff.js`: give it this run's LCOV file
and `main`'s, and it prints a Markdown per-file coverage diff. It works on a
laptop. Nothing in CI uses it yet - reviewers still only see the Jest summary
in the job log, which nobody opens.

Please wire it into GitHub Actions:

- `main` needs to keep its coverage somewhere PR runs can get at it, to serve
  as the baseline.
- Every pull request should show reviewers the diff for its latest push on
  the PR conversation.

Things to know: the `ci` workflow is a required status check for merging, so a
problem in the reporting must not block merges. Coverage of `main` is produced
by this same workflow on push. Some long-lived PRs are opened from branches cut
before `main` ever produced a coverage file, and artifacts expire after 90 days
on this repository.

## Output Specification

1. Updated `.github/workflows/ci.yml`.
2. Any change to `scripts/coverage-diff.js` you need (keep the CLI usable).

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront",
  "private": true,
  "scripts": {
    "test": "jest --coverage --coverageReporters=lcov --coverageReporters=text-summary"
  },
  "devDependencies": {
    "jest": "29.7.0"
  }
}

=============== FILE: .github/workflows/ci.yml ===============
name: ci

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: npm
      - run: npm ci
      - run: npm test

=============== FILE: scripts/coverage-diff.js ===============
'use strict';

// Usage: node scripts/coverage-diff.js <current lcov.info> <baseline lcov.info>
const fs = require('node:fs');

function parse(text) {
  const out = {};
  let path = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('SF:')) { path = line.slice(3).trim(); out[path] = { lf: 0, lh: 0 }; }
    else if (path && line.startsWith('LF:')) out[path].lf = Number(line.slice(3));
    else if (path && line.startsWith('LH:')) out[path].lh = Number(line.slice(3));
  }
  return out;
}

const pct = (f) => (f.lf ? (100 * f.lh) / f.lf : 100);

const cur = parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = parse(fs.readFileSync(process.argv[3], 'utf8'));

const rows = Object.keys(cur)
  .map((p) => ({ p, now: pct(cur[p]), d: base[p] ? pct(cur[p]) - pct(base[p]) : null }))
  .filter((r) => r.d === null || Math.abs(r.d) >= 0.5)
  .sort((a, b) => (a.d ?? -Infinity) - (b.d ?? -Infinity));

console.log('## Coverage diff vs main\n');
console.log('| File | Line % | Change |\n|---|---|---|');
for (const r of rows) {
  console.log(`| \`${r.p}\` | ${r.now.toFixed(1)} | ${r.d === null ? 'new file' : r.d.toFixed(1)} |`);
}
