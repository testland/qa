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
