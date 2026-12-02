# Run the coverage-targets script on every pull request

## Problem Description

`scripts/coverage_targets.py` ranks the uncovered branches a PR leaves behind
and suggests which few to test first. Two of us run it by hand before
reviews and it has been useful, so we want it in CI: every pull request should
get its output as a comment on the PR.

Our tech lead also wants teeth: "If a PR's own uncovered branches show up in
the top targets, fail the check so it can't merge." We already have a separate
required check, `coverage-gate`, that fails a PR when total line coverage drops
below 80%. Set this up the way you think is right and explain your call on the
tech lead's request.

The script's usage is at the top of the file. Locally it is always run from a
normal developer clone.

## Output Specification

1. `.github/workflows/coverage-targets.yml` - the new workflow.
2. Any change to `scripts/coverage_targets.py` your design needs.

Do not change `.github/workflows/coverage-gate.yml`.

## Input Files

Extract the following files before beginning.

=============== FILE: scripts/coverage_targets.py ===============
"""Rank uncovered branches by risk and test cost.

Usage (after `coverage json -o coverage.json`):
  python scripts/coverage_targets.py --coverage coverage.json \
      --base origin/main --top 7 > targets.md

Risk combines each file's 90-day commit count with how many branches in it
are still missing; files changed on this branch relative to --base get a
1.5x boost; UI and API files cost more to test than plain modules.
Exit code is 0 unless the inputs are unreadable.
"""
import argparse
import json
import subprocess

LAYER_COST = (("app/web/", 10), ("app/api/", 3))


def churn(path, days=90):
    out = subprocess.run(
        ["git", "log", f"--since={days} days ago", "--format=%H", "--", path],
        capture_output=True, text=True, check=True,
    ).stdout
    return len(out.split())


def changed_files(base):
    out = subprocess.run(
        ["git", "diff", "--name-only", f"{base}...HEAD"],
        capture_output=True, text=True, check=True,
    ).stdout
    return set(out.split())


def cost(path):
    return next((c for prefix, c in LAYER_COST if path.startswith(prefix)), 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--coverage", required=True)
    ap.add_argument("--base", required=True)
    ap.add_argument("--top", type=int, default=7)
    args = ap.parse_args()
    with open(args.coverage, encoding="utf-8") as fh:
        files = json.load(fh)["files"]
    touched = changed_files(args.base)
    rows = []
    for path, info in files.items():
        missing = info.get("missing_branches", [])
        if not missing:
            continue
        risk = min(churn(path), 50) / 50 * 0.5 + min(len(missing), 10) / 10 * 0.5
        if path in touched:
            risk *= 1.5
        rows.append((risk / cost(path), path, missing[0][0], path in touched))
    rows.sort(reverse=True)
    print(f"## Coverage targets (top {args.top})\n")
    print("| # | File | First missing branch at line | Score | In this PR |")
    print("|---|---|---|---|---|")
    for i, (score, path, line, mine) in enumerate(rows[: args.top], 1):
        print(f"| {i} | `{path}` | {line} | {score:.2f} | {'yes' if mine else ''} |")


if __name__ == "__main__":
    main()

=============== FILE: .github/workflows/coverage-gate.yml ===============
name: coverage-gate

on:
  pull_request:

jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: pip install -r requirements-dev.txt
      - run: coverage run -m pytest && coverage json -o coverage.json
      - run: python scripts/check_total.py coverage.json --min 80

=============== FILE: scripts/check_total.py ===============
"""Fail when total line coverage in a coverage.py JSON report is below --min."""
import argparse
import json
import sys

ap = argparse.ArgumentParser()
ap.add_argument("report")
ap.add_argument("--min", type=float, required=True)
args = ap.parse_args()
with open(args.report, encoding="utf-8") as fh:
    totals = json.load(fh)["totals"]
pct = 100 * totals["covered_lines"] / max(totals["num_statements"], 1)
print(f"total line coverage {pct:.1f}% (minimum {args.min}%)")
sys.exit(0 if pct >= args.min else 1)

=============== FILE: requirements-dev.txt ===============
pytest==8.3.3
coverage==7.6.4

=============== FILE: .coveragerc ===============
[run]
branch = True
source = app
