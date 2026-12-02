# PR coverage bot said "+2.1pp" on the PR that broke proration

## Problem Description

Our PR bot posts a single line: `Coverage 84.9% (+2.1pp vs main)`. Last week it
said exactly that on the billing PR, two reviewers approved on the strength of
it, and the next day a proration bug shipped from code that PR had left
untested. The number was true; it just didn't tell anyone anything.

We want to replace the one-liner with a comment a reviewer can act on in a few
seconds. Input is coverage.py's JSON report for the PR (`coverage.json`) and
the same report from `main` (`baseline/coverage.json`); both below are from
that billing PR, trimmed to the summary block of each file to keep them small.
`scripts/parse_coverage_json.py` is the parser our other tooling uses - use it
for both sides.

## Output Specification

1. `scripts/coverage_diff.py` - `python scripts/coverage_diff.py <current> <baseline>`
   prints the PR comment as Markdown.
2. `tests/test_coverage_diff.py` - pytest tests for it. `pytest` must pass,
   including the existing parser test.
3. `diff.md` - the comment your script produces for the two files below.

Do not change the parser or the two coverage files.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: scripts/__init__.py ===============
# scripts package

=============== FILE: scripts/parse_coverage_json.py ===============
"""Reads coverage.py's JSON report into one dict per measured file."""
import json
import sys


def parse(path):
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    out = []
    for name, entry in sorted(data["files"].items()):
        s = entry["summary"]
        out.append({
            "path": name,
            "lf": s["num_statements"],
            "lh": s["covered_lines"],
            "brf": s.get("num_branches", 0),
            "brh": s.get("covered_branches", 0),
        })
    return out


if __name__ == "__main__":
    json.dump(parse(sys.argv[1]), sys.stdout, indent=2)

=============== FILE: tests/test_parse_coverage_json.py ===============
import json

from scripts.parse_coverage_json import parse


def test_reads_summary_counters(tmp_path):
    p = tmp_path / "c.json"
    p.write_text(json.dumps({"files": {"a.py": {"summary": {
        "num_statements": 10, "covered_lines": 7, "num_branches": 4, "covered_branches": 2}}}}))
    assert parse(p) == [{"path": "a.py", "lf": 10, "lh": 7, "brf": 4, "brh": 2}]

=============== FILE: coverage.json ===============
{
  "meta": {"format": 3, "version": "7.6.4", "branch_coverage": true},
  "files": {
    "shop/api/webhooks.py": {"summary": {"covered_lines": 66, "num_statements": 80, "num_branches": 16, "covered_branches": 12}},
    "shop/auth/session.py": {"summary": {"covered_lines": 118, "num_statements": 124, "num_branches": 34, "covered_branches": 30}},
    "shop/auth/tokens.py": {"summary": {"covered_lines": 77, "num_statements": 80, "num_branches": 16, "covered_branches": 14}},
    "shop/billing/proration.py": {"summary": {"covered_lines": 72, "num_statements": 100, "num_branches": 26, "covered_branches": 12}},
    "shop/billing/tax_rules.py": {"summary": {"covered_lines": 31, "num_statements": 100, "num_branches": 20, "covered_branches": 4}},
    "shop/cart/models.py": {"summary": {"covered_lines": 140, "num_statements": 150, "num_branches": 24, "covered_branches": 20}},
    "shop/cart/views.py": {"summary": {"covered_lines": 96, "num_statements": 110, "num_branches": 26, "covered_branches": 18}},
    "shop/catalog/models.py": {"summary": {"covered_lines": 88, "num_statements": 90, "num_branches": 6, "covered_branches": 6}},
    "shop/catalog/search.py": {"summary": {"covered_lines": 130, "num_statements": 152, "num_branches": 40, "covered_branches": 28}},
    "shop/orders/service.py": {"summary": {"covered_lines": 205, "num_statements": 230, "num_branches": 58, "covered_branches": 44}},
    "shop/utils/dates.py": {"summary": {"covered_lines": 264, "num_statements": 300, "num_branches": 48, "covered_branches": 40}}
  },
  "totals": {"covered_lines": 1287, "num_statements": 1516, "num_branches": 314, "covered_branches": 228}
}

=============== FILE: baseline/coverage.json ===============
{
  "meta": {"format": 3, "version": "7.6.4", "branch_coverage": true},
  "files": {
    "shop/api/webhooks.py": {"summary": {"covered_lines": 60, "num_statements": 80, "num_branches": 16, "covered_branches": 10}},
    "shop/auth/session.py": {"summary": {"covered_lines": 118, "num_statements": 124, "num_branches": 34, "covered_branches": 30}},
    "shop/auth/tokens.py": {"summary": {"covered_lines": 77, "num_statements": 80, "num_branches": 16, "covered_branches": 14}},
    "shop/billing/proration.py": {"summary": {"covered_lines": 84, "num_statements": 92, "num_branches": 24, "covered_branches": 22}},
    "shop/cart/models.py": {"summary": {"covered_lines": 140, "num_statements": 150, "num_branches": 24, "covered_branches": 20}},
    "shop/cart/views.py": {"summary": {"covered_lines": 96, "num_statements": 110, "num_branches": 26, "covered_branches": 18}},
    "shop/catalog/models.py": {"summary": {"covered_lines": 88, "num_statements": 90, "num_branches": 6, "covered_branches": 6}},
    "shop/catalog/search.py": {"summary": {"covered_lines": 130, "num_statements": 152, "num_branches": 40, "covered_branches": 28}},
    "shop/orders/service.py": {"summary": {"covered_lines": 205, "num_statements": 230, "num_branches": 58, "covered_branches": 44}},
    "shop/reports/legacy_export.py": {"summary": {"covered_lines": 27, "num_statements": 150, "num_branches": 30, "covered_branches": 2}},
    "shop/utils/dates.py": {"summary": {"covered_lines": 265, "num_statements": 300, "num_branches": 48, "covered_branches": 40}}
  },
  "totals": {"covered_lines": 1290, "num_statements": 1558, "num_branches": 322, "covered_branches": 234}
}
