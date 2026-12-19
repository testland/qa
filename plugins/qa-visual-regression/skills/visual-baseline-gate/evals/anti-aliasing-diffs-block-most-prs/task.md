# Visual gate blocks most PRs over rendering noise

## Problem Description

Our visual gate (`scripts/visual_gate.py`) holds the merge whenever the
classifier reports anything other than an accepted intentional change. Over the
last 20 PRs it blocked 15, and 11 of those were blocked only by `incidental`
rows - anti-aliasing and font hinting noise. People now add every incidental
snapshot to `.visual-acceptance.yml` just to get through, which defeats the
point of that file. `docs/last-20-prs.md` has the numbers.

Two proposals from the team thread:

> 1. Incidental means noise. Drop those rows in the gate and treat the PR as
>    clean.
>
> 2. Better: raise `maxDiffPixels` in `playwright.config.ts` from 100 to 2000
>    so noise never produces a diff in the first place, and the classifier has
>    less to do.

Before you decide, read the bottom of `docs/last-20-prs.md`.

## Output Specification

- Change `scripts/visual_gate.py` (and `playwright.config.ts` or the workflow
  if you decide to) so that rendering noise stops holding merges without
  letting anything through unseen.
- Update `tests/test_visual_gate.py` to cover the new behaviour;
  `python -m pytest` must pass with only the standard library and pytest.
- Write `docs/visual-gate-noise.md` with your answer to both proposals and
  what a PR author and a reviewer now see for each kind of row.

## Input Files

Extract the following files before beginning.

=============== FILE: scripts/visual_gate.py ===============
"""Visual baseline gate: one go/no-go for the PR from the classifier output."""
import json
import sys


def decide(classifications, accepted):
    blockers = []
    for c in classifications:
        if c["category"] == "unchanged":
            continue
        if c["category"] == "intentional" and c["snapshot"] in accepted:
            continue
        blockers.append({**c, "reason": f"{c['category']} change"})
    return {"verdict": "no-go" if blockers else "go", "blockers": blockers}


def main():
    import yaml  # available in CI

    with open("visual-classifications.json") as fh:
        classifications = json.load(fh)
    try:
        with open(".visual-acceptance.yml") as fh:
            doc = yaml.safe_load(fh) or {}
    except FileNotFoundError:
        doc = {}
    accepted = {s["snapshot"] for s in doc.get("snapshots", [])}
    result = decide(classifications, accepted)
    with open("visual-gate.json", "w") as fh:
        json.dump(result, fh, indent=2)
    print(f"Visual gate: {result['verdict'].upper()} ({len(result['blockers'])} blocking)")
    return 0 if result["verdict"] == "go" else 1


if __name__ == "__main__":
    sys.exit(main())

=============== FILE: tests/test_visual_gate.py ===============
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from visual_gate import decide  # noqa: E402


def row(name, category, pattern=None):
    return {"snapshot": name, "engine": "playwright", "category": category, "pattern": pattern}


def test_regression_blocks():
    assert decide([row("cart-375", "regression")], set())["verdict"] == "no-go"


def test_accepted_intentional_passes():
    assert decide([row("cart-375", "intentional")], {"cart-375"})["verdict"] == "go"


def test_unchanged_passes():
    assert decide([row("cart-375", "unchanged")], set())["verdict"] == "go"

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/visual',
  expect: {
    toHaveScreenshot: { maxDiffPixels: 100, animations: 'disabled' },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: .github/workflows/visual.yml ===============
name: visual
on: pull_request
permissions:
  contents: read
  pull-requests: write
jobs:
  visual:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: pip install pyyaml
      # ... screenshot checks and classifier steps produce visual-classifications.json ...
      - name: Visual gate
        run: python scripts/visual_gate.py

=============== FILE: docs/last-20-prs.md ===============
# Visual gate, last 20 PRs

| Outcome | PRs |
|---------|----:|
| GO | 5 |
| NO-GO with a regression row | 3 |
| NO-GO with an unaccepted intentional row only | 1 |
| NO-GO with incidental rows only | 11 |

Incidental rows over the period, by `pattern`:

| pattern | rows |
|---------|-----:|
| anti-aliasing | 41 |
| font-bump | 17 |
| sub-pixel-drift | 9 |
| layout-shift | 2 |
| null | 1 |

The two `layout-shift` rows were on `pricing-mobile-375` in PR 2862 and
PR 2870. Both were added to `.visual-acceptance.yml` by the PR author to get
through. PR 2870's turned out to be a real margin collapse that shipped and
was reported by a customer. Largest diff among all incidental rows: 412 px.
The margin collapse diff was 1,380 px.
