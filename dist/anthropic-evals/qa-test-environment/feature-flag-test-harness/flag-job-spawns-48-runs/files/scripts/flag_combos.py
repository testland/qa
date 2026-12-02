"""Prints the flag combinations the flag-matrix CI job runs, one job each.

Usage: python scripts/flag_combos.py tests/flag-matrix.json
Output: compact JSON array of {"name": str, "flags": {flag: value}}, which
the workflow feeds to the job matrix; each job exports `flags` as FLAGS_JSON.
"""
import itertools
import json
import sys


def _fmt(value):
    return json.dumps(value) if isinstance(value, bool) else str(value)


def combos(matrix):
    names = sorted(matrix["flags"])
    spaces = [matrix["flags"][n]["values"] for n in names]
    out = []
    for values in itertools.product(*spaces):
        flags = dict(zip(names, values))
        name = ",".join(f"{n}={_fmt(v)}" for n, v in flags.items())
        out.append({"name": name, "flags": flags})
    return out


def main(path):
    with open(path) as f:
        matrix = json.load(f)
    print(json.dumps(combos(matrix), separators=(",", ":")))


if __name__ == "__main__":
    main(sys.argv[1])
