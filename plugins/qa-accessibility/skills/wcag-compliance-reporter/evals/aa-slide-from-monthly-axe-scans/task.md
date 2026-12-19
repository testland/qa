# Monthly accessibility slide should show failures per WCAG criterion

## Problem Description

Every month `scripts/summarize.py` turns the axe scans of our three app areas
into the numbers on the accessibility slide. The VP has asked for the slide to
change: instead of the level buckets, she wants one table against our WCAG 2.2
AA target - which success criteria fail, how many instances, on which pages -
and one verdict line underneath.

The headline figure on the slide has always been the script's "WCAG 2.2 AA
failures" number. Last month it was 26, and she follows the trend month to
month, so the headline needs to stay comparable.

This month's scans are in `scans/` (`scans/run.sh` is how they were produced).

## Output Specification

- Update `scripts/summarize.py` to produce the per-criterion table and the
  verdict, and write this month's slide content to `report/wcag-aa.md`.
- Add tests for the new behaviour in `tests/test_summarize.py`; keep the
  existing tests passing unless one of them asserts something you have changed
  on purpose, in which case say why in the report. `python -m pytest` must pass.
- Standard library only.

## Input Files

Extract the following files before beginning.

=============== FILE: scans/run.sh ===============
#!/usr/bin/env bash
# Monthly scan of the three app areas on staging.
set -euo pipefail
for page in dashboard settings reports; do
  npx @axe-core/cli "https://staging.app.example/$page" \
    --tags wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa,wcag2aaa,best-practice \
    --save "scans/$page.json"
done

=============== FILE: scans/dashboard.json ===============
{
  "url": "https://staging.app.example/dashboard",
  "violations": [
    { "id": "color-contrast", "impact": "serious", "tags": ["cat.color", "wcag2aa", "wcag143"],
      "nodes": [{ "target": [".kpi .delta"] }, { "target": [".kpi .period"] }, { "target": [".chart-legend li"] }] },
    { "id": "color-contrast-enhanced", "impact": "serious", "tags": ["cat.color", "wcag2aaa", "wcag146"],
      "nodes": [{ "target": [".kpi h3"] }, { "target": [".kpi .value"] }, { "target": [".nav a"] }, { "target": [".nav a.active"] }, { "target": [".table th"] }, { "target": [".table td.num"] }, { "target": [".footer small"] }] },
    { "id": "region", "impact": "moderate", "tags": ["cat.keyboard", "best-practice"],
      "nodes": [{ "target": [".banner"] }, { "target": [".toast-host"] }, { "target": [".kpi-strip"] }, { "target": [".chart"] }, { "target": [".footer"] }] },
    { "id": "heading-order", "impact": "moderate", "tags": ["cat.semantics", "best-practice"],
      "nodes": [{ "target": [".kpi h4"] }] }
  ]
}

=============== FILE: scans/settings.json ===============
{
  "url": "https://staging.app.example/settings",
  "violations": [
    { "id": "form-field-multiple-labels", "impact": "moderate", "tags": ["cat.forms", "wcag2a", "wcag332"],
      "nodes": [{ "target": ["#display-name"] }, { "target": ["#timezone"] }] },
    { "id": "link-name", "impact": "serious", "tags": ["cat.name-role-value", "wcag2a", "wcag244", "wcag412"],
      "nodes": [{ "target": [".avatar > a"] }] },
    { "id": "target-size", "impact": "serious", "tags": ["cat.sensory-and-visual-cues", "wcag22aa", "wcag258"],
      "nodes": [{ "target": [".chip .remove"] }, { "target": [".chip:nth-child(2) .remove"] }, { "target": [".chip:nth-child(3) .remove"] }, { "target": [".pager a.prev"] }] },
    { "id": "landmark-one-main", "impact": "moderate", "tags": ["cat.semantics", "best-practice"],
      "nodes": [{ "target": ["html"] }] }
  ]
}

=============== FILE: scans/reports.json ===============
{
  "url": "https://staging.app.example/reports",
  "violations": [
    { "id": "meta-viewport", "impact": "moderate", "tags": ["cat.sensory-and-visual-cues", "wcag2aa", "wcag144"],
      "nodes": [{ "target": ["meta[name=\"viewport\"]"] }] },
    { "id": "image-alt", "impact": "critical", "tags": ["cat.text-alternatives", "wcag2a", "wcag111"],
      "nodes": [{ "target": ["img.report-thumb"] }, { "target": ["img.owner-avatar"] }] },
    { "id": "color-contrast-enhanced", "impact": "serious", "tags": ["cat.color", "wcag2aaa", "wcag146"],
      "nodes": [{ "target": [".report-row .meta"] }, { "target": [".report-row .size"] }, { "target": [".filters label"] }, { "target": [".pager"] }] },
    { "id": "region", "impact": "moderate", "tags": ["cat.keyboard", "best-practice"],
      "nodes": [{ "target": [".filters"] }, { "target": [".bulk-actions"] }, { "target": [".pager"] }] }
  ]
}

=============== FILE: scripts/summarize.py ===============
"""Turn the monthly axe scans into the numbers on the accessibility slide."""
import json
import sys
from collections import defaultdict

# axe impact -> WCAG conformance level
LEVEL = {"critical": "A", "serious": "AA", "moderate": "AAA", "minor": "AAA"}


def load(paths):
    pages = []
    for path in paths:
        with open(path) as fh:
            pages.append(json.load(fh))
    return pages


def summarize(pages):
    by_level = defaultdict(int)
    by_rule = defaultdict(lambda: {"count": 0, "pages": set()})
    for page in pages:
        for v in page["violations"]:
            n = len(v["nodes"])
            by_level[LEVEL[v["impact"]]] += n
            by_rule[v["id"]]["count"] += n
            by_rule[v["id"]]["pages"].add(page["url"])
    return {
        "by_level": dict(by_level),
        "by_rule": dict(by_rule),
        "aa_failures": by_level["A"] + by_level["AA"],
    }


if __name__ == "__main__":
    s = summarize(load(sys.argv[1:]))
    print(f"WCAG 2.2 AA failures: {s['aa_failures']}")
    for level in ("A", "AA", "AAA"):
        print(f"  Level {level}: {s['by_level'].get(level, 0)}")

=============== FILE: tests/test_summarize.py ===============
from scripts.summarize import summarize


def violation(rule, impact, tags, n):
    return {"id": rule, "impact": impact, "tags": tags,
            "nodes": [{"target": [f"#n{i}"]} for i in range(n)]}


def test_counts_instances_per_rule():
    pages = [{"url": "/a", "violations": [violation("image-alt", "critical", ["wcag2a", "wcag111"], 2)]},
             {"url": "/b", "violations": [violation("image-alt", "critical", ["wcag2a", "wcag111"], 1)]}]
    s = summarize(pages)
    assert s["by_rule"]["image-alt"]["count"] == 3
    assert s["by_rule"]["image-alt"]["pages"] == {"/a", "/b"}


def test_aa_total_includes_level_a():
    pages = [{"url": "/a", "violations": [
        violation("image-alt", "critical", ["wcag2a", "wcag111"], 2),
        violation("color-contrast", "serious", ["wcag2aa", "wcag143"], 3),
    ]}]
    assert summarize(pages)["aa_failures"] == 5

=============== FILE: conftest.py ===============
# Makes the repository root importable for the tests.
