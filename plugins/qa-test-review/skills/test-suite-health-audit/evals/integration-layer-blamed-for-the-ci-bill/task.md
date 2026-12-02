# CI bill review: is the integration layer the problem?

## Problem Description

Finance flagged our CI spend for the storefront monorepo, and our engineering
manager has put a proposal on the agenda for Thursday's staff meeting: cut the
integration test layer in half, starting with the slowest files, because it
costs far more minutes per defect caught than the unit layer. The working is in
`notes/cost-proposal.md`.

Before Thursday I want an independent health audit of the suite as a whole,
with one verdict, and a clear view on the proposal. The tiers are declared in
`jest.config.js` (one Jest project per tier), the agreed mix is in
`docs/testing.md`, and `metrics/q4-suite-metrics.json` has the last quarter's
numbers per tier, pulled from CI and from git.

## Output Specification

Write `audit/suite-health.md` with the verdict, the numbers behind it, and a
section responding to the proposal. Do not change anything under `metrics/`,
`notes/`, `docs/` or `jest.config.js`.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/testing.md ===============
# Testing at storefront

Target mix, by number of test files: 70% unit, 20% integration, 10% end-to-end.

Unit and integration run on every push. End-to-end runs on merge to main and
nightly.

=============== FILE: jest.config.js ===============
module.exports = {
  projects: [
    { displayName: 'unit', testMatch: ['<rootDir>/packages/*/test/unit/**/*.test.ts'] },
    { displayName: 'integration', testMatch: ['<rootDir>/packages/*/test/integration/**/*.test.ts'] },
    { displayName: 'e2e', testMatch: ['<rootDir>/e2e/**/*.test.ts'] },
  ],
};

=============== FILE: metrics/q4-suite-metrics.json ===============
{
  "window": { "from": "2026-09-01", "to": "2026-11-30", "days": 91 },
  "notes": {
    "runs": "main-branch pipeline runs of that tier in the window",
    "run_minutes": "summed wall-clock minutes of that tier's jobs over those runs",
    "failed_then_passed": "runs where the tier failed, then passed on re-run with no new commit",
    "defect_fix_commits": "commits tagged fix: or revert: in the window that also changed a test file in that tier"
  },
  "tiers": {
    "unit": { "files": 410, "runs": 600, "run_minutes": 1900, "failed_then_passed": 2, "defect_fix_commits": 38 },
    "integration": { "files": 112, "runs": 600, "run_minutes": 6400, "failed_then_passed": 23, "defect_fix_commits": 52 },
    "e2e": { "files": 46, "runs": 150, "run_minutes": 9800, "failed_then_passed": 10, "defect_fix_commits": 25 }
  }
}

=============== FILE: notes/cost-proposal.md ===============
# Proposal: halve the integration layer

Minutes per defect caught, last quarter:

| Tier | Run minutes | Defect fixes | Minutes per defect |
|---|---:|---:|---:|
| Unit | 1,900 | 38 | 50 |
| Integration | 6,400 | 52 | 123 |

Integration costs about 2.5x what unit does per defect, and it is 6,400 of
our 18,100 test minutes. Deleting the slowest 56 integration files would save
roughly 4,000 minutes a quarter. End-to-end is excluded from this proposal
because it only runs on merge and nightly.
