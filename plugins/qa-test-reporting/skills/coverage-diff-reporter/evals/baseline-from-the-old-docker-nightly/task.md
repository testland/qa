# PR coverage comment: per-file diff against main

## Problem Description

Our PR bot currently posts one number - total line coverage - and reviewers
keep approving PRs that quietly drop coverage on the files that matter. We want
the PR comment to show, per file, how this PR's coverage compares with `main`.

Inputs we already have in CI:

- `coverage/lcov.info` - this PR's coverage, written by the PR job, which runs
  directly on the GitHub runner.
- `baseline/lcov.info` - `main`'s coverage, downloaded from the artifact of the
  nightly job on `main`. That nightly is the old one that still runs the suite
  inside our Docker `app` image; we'll move it over eventually.

`lib/lcov.js` is the LCOV parser the rest of our tooling uses; use it for both
files. Both files below are real ones from the PR currently open
(checkout discounts rework).

## Output Specification

1. `scripts/coverage-diff.js` - `node scripts/coverage-diff.js <current> <baseline>`
   prints the Markdown comment to stdout.
2. `test/coverage-diff.test.js` - tests for the diff logic. `npm test` must pass,
   including the existing parser test.
3. `diff.md` - the comment your script produces for the two files below.

Do not change `lib/` or the two coverage files.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-coverage",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: lib/lcov.js ===============
'use strict';

// Parses an LCOV tracefile into one entry per SF record.
function parseLcov(text) {
  const files = [];
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('SF:')) cur = { path: line.slice(3), lf: 0, lh: 0, brf: 0, brh: 0 };
    else if (cur && /^(LF|LH|BRF|BRH):/.test(line)) {
      const [key, val] = line.split(':');
      cur[key.toLowerCase()] = Number(val);
    } else if (cur && line === 'end_of_record') {
      files.push(cur);
      cur = null;
    }
  }
  return files;
}

module.exports = { parseLcov };

=============== FILE: test/lcov.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseLcov } = require('../lib/lcov');

test('reads counters per source file', () => {
  const files = parseLcov('SF:src/a.js\nLF:10\nLH:7\nBRF:4\nBRH:2\nend_of_record\n');
  assert.deepEqual(files, [{ path: 'src/a.js', lf: 10, lh: 7, brf: 4, brh: 2 }]);
});

=============== FILE: coverage/lcov.info ===============
TN:
SF:src/auth/session.js
LF:60
LH:54
BRF:20
BRH:17
end_of_record
SF:src/cart.js
LF:52
LH:34
BRF:16
BRH:8
end_of_record
SF:src/checkout/discount-stack.js
LF:40
LH:14
BRF:12
BRH:3
end_of_record
SF:src/orders/list.js
LF:40
LH:37
BRF:12
BRH:10
end_of_record
SF:src/shipping/rates.js
LF:44
LH:37
BRF:14
BRH:10
end_of_record
SF:src/utils/money.js
LF:30
LH:30
BRF:6
BRH:6
end_of_record

=============== FILE: baseline/lcov.info ===============
TN:
SF:/app/src/auth/session.js
LF:60
LH:54
BRF:20
BRH:17
end_of_record
SF:/app/src/cart.js
LF:50
LH:39
BRF:16
BRH:12
end_of_record
SF:/app/src/legacy/old-checkout.js
LF:50
LH:11
BRF:20
BRH:2
end_of_record
SF:/app/src/orders/list.js
LF:40
LH:35
BRF:12
BRH:9
end_of_record
SF:/app/src/shipping/rates.js
LF:44
LH:38
BRF:14
BRH:11
end_of_record
SF:/app/src/utils/money.js
LF:30
LH:30
BRF:6
BRH:6
end_of_record
