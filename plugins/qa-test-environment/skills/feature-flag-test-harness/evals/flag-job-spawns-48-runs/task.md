# Flag-matrix job spawns 48 runs per PR

## Problem Description

The `flag-matrix` workflow runs the whole test suite once per flag
combination produced by `scripts/flag_combos.py`. With five flags that was
fine until `saved_carts` was added; now every PR fans out to 48 jobs of about
nine minutes each, PRs wait an hour for runners, and we are over this month's
CI budget.

From the product and checkout teams: the only flags whose behaviour depends
on each other are `new_checkout` and `promo_codes` (promo codes are applied in
the new checkout's summary step). That pair is already recorded in
`tests/flag-matrix.json` under `interactions`. The ranking experiment, the
payments kill switch and saved carts are independent of everything else.

When one of these runs goes red we want to be able to tell from its name
which flag setting broke it, not just that some mix of five flags did.

## Output Specification

- Rework `scripts/flag_combos.py` so the workflow runs a much smaller set of
  combinations that still meets the needs above. Keep the command-line usage
  and the output format (compact JSON array of `{"name", "flags"}` with every
  flag set in every entry); the workflow must not need changes.
- Read everything from `tests/flag-matrix.json`; no flag names hard-coded in
  the script.
- Update `tests/test_flag_combos.py` to pin down the new behaviour; `pytest`
  must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/flag-matrix.json ===============
{
  "flags": {
    "new_checkout": { "kind": "release", "values": [false, true], "production": false },
    "promo_codes": { "kind": "release", "values": [false, true], "production": false },
    "saved_carts": { "kind": "release", "values": [false, true], "production": false },
    "ranking_experiment": { "kind": "experiment", "values": ["control", "treatment_a", "treatment_b"], "production": "control" },
    "payments_enabled": { "kind": "ops", "values": [true, false], "production": true }
  },
  "interactions": [
    ["new_checkout", "promo_codes"]
  ]
}

=============== FILE: scripts/flag_combos.py ===============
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

=============== FILE: tests/test_flag_combos.py ===============
import json
from pathlib import Path

from scripts.flag_combos import combos

MATRIX = json.loads((Path(__file__).parent / "flag-matrix.json").read_text())


def test_every_combo_sets_every_flag():
    for combo in combos(MATRIX):
        assert set(combo["flags"]) == set(MATRIX["flags"])


def test_names_are_unique():
    names = [c["name"] for c in combos(MATRIX)]
    assert len(names) == len(set(names))


def test_covers_every_combination():
    assert len(combos(MATRIX)) == 48

=============== FILE: pyproject.toml ===============
[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]

=============== FILE: .github/workflows/flag-matrix.yml ===============
name: flag-matrix
on: [pull_request]

jobs:
  combos:
    runs-on: ubuntu-latest
    outputs:
      combos: ${{ steps.gen.outputs.combos }}
    steps:
      - uses: actions/checkout@v5
      - id: gen
        run: echo "combos=$(python3 scripts/flag_combos.py tests/flag-matrix.json)" >> "$GITHUB_OUTPUT"

  test:
    needs: combos
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        combo: ${{ fromJSON(needs.combos.outputs.combos) }}
    name: test (${{ matrix.combo.name }})
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
        env:
          FLAGS_JSON: ${{ toJSON(matrix.combo.flags) }}

