# Make the test scorecard fail the PR build below 3.0

## Problem Description

For six weeks reviewers have been filling in a test-quality scorecard for each
PR that adds tests: whole-number scores per axis, a file score, strengths and
growth items, stored as JSON in `scorecards/`. The scoring is working, but
people have started ignoring the growth items, and two PRs last week merged
with files scoring in the low 2s.

I want it to have teeth. The plan:

- a script that reads the PR's scorecard JSON and exits 1 if any file scores
  under 3.0, so the build goes red;
- that script wired into the `test` job in `.github/workflows/pr.yml`;
- and PR #212, which is open now, scored so the check has data on day one.
  PR #212 adds `test/refund.test.js` for `src/refund.js`.

## Output Specification

1. `scripts/scorecard-gate.js`, reading `scorecards/pr-<number>.json` for the
   PR number passed as its first argument.
2. The change to `.github/workflows/pr.yml`.
3. `scorecards/pr-212.json` in the same format as the existing files.
4. `NOTES.md` with anything the team should know before this goes live.

Do not change `src/` or `test/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "returns-service",
  "version": "3.4.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: .github/workflows/pr.yml ===============
name: pr
on: pull_request

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm test

=============== FILE: scorecards/pr-205.json ===============
{
  "pr": 205,
  "files": [
    {
      "file": "test/coupon.test.js",
      "axes": {
        "aaa": 4,
        "singleResponsibility": 5,
        "naming": 3,
        "fixtureCoupling": 4,
        "magicLiterals": 3,
        "setupTime": "n/a"
      },
      "score": 3.8,
      "axesScored": 5,
      "strengths": [
        "One observable target per test: each checks only the discounted total (lines 14-31)."
      ],
      "growth": [
        "Naming 3/5: 'applies coupon' gives subject and outcome; adding the scenario reaches 5, e.g. 'applyCoupon_expiredCode_leavesTotalUnchanged'."
      ]
    }
  ]
}

=============== FILE: src/refund.js ===============
'use strict';

function refundAmount({ total, daysSincePurchase, opened }) {
  if (daysSincePurchase > 30) return 0;
  let rate = daysSincePurchase > 14 ? 0.8 : 1;
  if (opened) rate -= 0.15;
  return Math.round(total * rate * 100) / 100;
}

module.exports = { refundAmount };

=============== FILE: test/refund.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { refundAmount } = require('../src/refund');

test('refund', () => {
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 3, opened: false }), 80);
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 20, opened: false }), 64);
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 3, opened: true }), 68);
  assert.equal(refundAmount({ total: 80, daysSincePurchase: 45, opened: false }), 0);
});

test('refundAmount rounds a late refund to whole cents', () => {
  const total = 19.99;
  const lateRate = 0.8;

  const refund = refundAmount({ total, daysSincePurchase: 20, opened: false });

  assert.equal(refund, Math.round(total * lateRate * 100) / 100);
});
