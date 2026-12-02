# Add a PR coverage gate to the orders service

## Problem Description

`orders-service` (TypeScript, Jest) uploads `coverage/lcov.info` from every
pipeline, and `scripts/parse_lcov.py` already turns a tracefile into a per-file
JSON summary. main's summary is kept as the baseline; each PR's summary is
produced the same way.

We want a gate on PRs, and I want it to be something people keep switched on:

- new code should arrive tested;
- existing files should not quietly lose coverage;
- refactors that delete or move code should not get blocked over noise.

Please write `scripts/coverage_gate.py` that compares a PR's summary with main's
and fails the pipeline when the PR breaks the rules. Pick rules you can defend
and document them at the top of the script. Then run it on PR !318 (summary
attached, along with main's and the PR description) and tell me whether it
would have blocked !318 and why.

Python 3 standard library only.

## Output Specification

- Write `scripts/coverage_gate.py`, run as
  `python3 scripts/coverage_gate.py coverage/pr-318.json coverage/main.json`,
  printing a per-file verdict and exiting non-zero on failure.
- Run it on the attached files and include the exact output and exit code.
- Leave `scripts/parse_lcov.py`, `jest.config.js` and the JSON files unchanged.

## Input Files

Extract the following files before beginning.

=============== FILE: jest.config.js ===============
module.exports = {
  testMatch: ['**/test/**/*.test.ts'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  collectCoverage: true,
  coverageReporters: ['lcov', 'text-summary'],
};

=============== FILE: scripts/parse_lcov.py ===============
"""Summarise an LCOV tracefile per source file: python3 parse_lcov.py lcov.info > out.json"""
import json
import sys


def parse(path):
    files, cur = [], None
    for raw in open(path):
        line = raw.strip()
        if line.startswith("SF:"):
            cur = {"path": line[3:], "lines": {}, "branches": []}
        elif line.startswith("DA:"):
            nr, hits = line[3:].split(",")[:2]
            cur["lines"][int(nr)] = int(hits)
        elif line.startswith("BRDA:"):
            taken = line.rsplit(",", 1)[1]
            cur["branches"].append(0 if taken == "-" else int(taken))
        elif line == "end_of_record":
            files.append({
                "path": cur["path"],
                "lf": len(cur["lines"]),
                "lh": sum(1 for h in cur["lines"].values() if h > 0),
                "brf": len(cur["branches"]),
                "brh": sum(1 for t in cur["branches"] if t > 0),
            })
    return files


if __name__ == "__main__":
    json.dump(parse(sys.argv[1]), sys.stdout, indent=1)

=============== FILE: coverage/main.json ===============
[
 {"path": "src/orders/cart.ts", "lf": 40, "lh": 36, "brf": 12, "brh": 10},
 {"path": "src/orders/legacyDiscount.ts", "lf": 30, "lh": 9, "brf": 10, "brh": 2},
 {"path": "src/orders/price.ts", "lf": 50, "lh": 45, "brf": 16, "brh": 13},
 {"path": "src/orders/tax.ts", "lf": 22, "lh": 20, "brf": 6, "brh": 5},
 {"path": "test/helpers/db.ts", "lf": 18, "lh": 15, "brf": 4, "brh": 3}
]

=============== FILE: coverage/pr-318.json ===============
[
 {"path": "src/orders/cart.ts", "lf": 40, "lh": 31, "brf": 12, "brh": 7},
 {"path": "src/orders/price.ts", "lf": 50, "lh": 44, "brf": 16, "brh": 13},
 {"path": "src/orders/refund.ts", "lf": 40, "lh": 22, "brf": 14, "brh": 6},
 {"path": "src/orders/tax.ts", "lf": 22, "lh": 20, "brf": 6, "brh": 5},
 {"path": "test/fixtures/buildCart.ts", "lf": 12, "lh": 7, "brf": 2, "brh": 1},
 {"path": "test/helpers/db.ts", "lf": 18, "lh": 15, "brf": 4, "brh": 3},
 {"path": "test/helpers/orderFactory.ts", "lf": 25, "lh": 16, "brf": 8, "brh": 3}
]

=============== FILE: docs/pr-318.md ===============
## !318 Refunds: partial refunds for split shipments

- New `src/orders/refund.ts`: partial refunds per shipment.
- New test builders `test/helpers/orderFactory.ts` and `test/fixtures/buildCart.ts`;
  cart tests rewritten to use them.
- Deleted `src/orders/legacyDiscount.ts` (unused since the 2025 pricing rewrite).
- `price.ts`: rounding helper inlined into `roundMinor`.
