"""Build the WCAG 2.2 A/AA conformance table for bids from the nightly axe scan."""
import json
import sys


def load_criteria(path="data/wcag22-a-aa.json"):
    with open(path) as fh:
        return json.load(fh)


def sc_from_tag(tag):
    """'wcag143' -> '1.4.3', 'wcag1410' -> '1.4.10'; None for level tags."""
    digits = tag[4:]
    if not tag.startswith("wcag") or not digits.isdigit():
        return None
    return f"{digits[0]}.{digits[1]}.{digits[2:]}"


def failing_criteria(scan):
    failing = {}
    for page in scan["pages"]:
        for v in page["violations"]:
            for tag in v["tags"]:
                sc = sc_from_tag(tag)
                if sc:
                    failing.setdefault(sc, set()).add(page["url"])
    return failing


def summary(criteria, failing):
    rows = []
    for sc, level, title in criteria:
        if sc in failing:
            rows.append((sc, level, title, "Does Not Support", ", ".join(sorted(failing[sc]))))
        else:
            rows.append((sc, level, title, "Supports", ""))
    return rows


def render(rows):
    out = ["| Criterion | Level | Conformance | Remarks |", "|---|---|---|---|"]
    for sc, level, title, status, remarks in rows:
        out.append(f"| {sc} {title} | {level} | {status} | {remarks} |")
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    scan = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "scans/axe-results.json"))
    print(render(summary(load_criteria(), failing_criteria(scan))), end="")
