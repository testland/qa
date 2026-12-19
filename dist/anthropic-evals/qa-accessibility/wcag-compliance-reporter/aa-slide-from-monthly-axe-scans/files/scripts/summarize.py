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
