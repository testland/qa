# Broken checkout button merged with the visual gate green

## Problem Description

PR 2291 changed the checkout page. After it merged, the "Place order" button
rendered white text on a white background for every customer until a hotfix
two hours later. The visual gate on that PR said GO. `docs/incident-2291.md`
has the gate output and what we have pieced together so far.

The gate (`scripts/visual_gate.py`) is supposed to make sure that a changed
baseline only gets through when someone other than the person who made the
change has signed off on it. It has a check for exactly that, with tests, and
the tests pass. Yet here we are.

Work out how PR 2291 got through, and close the hole so the same thing cannot
happen on the next PR.

## Output Specification

- Fix `scripts/visual_gate.py` and `.github/workflows/visual.yml` as needed.
- Extend `tests/test_visual_gate.py` so the hole is covered by tests;
  `python -m pytest` must pass with only the standard library and pytest.
- Write `docs/incident-2291-gate.md`: how the change got through, step by step
  with the evidence, and what now stops it.

## Input Files

Extract the following files before beginning.

=============== FILE: scripts/visual_gate.py ===============
"""Visual baseline gate: one go/no-go for the PR from the classifier output."""
import json
import sys


def decide(classifications, acceptance, pr_author):
    acceptance = acceptance or {}
    accepted = {s["snapshot"] for s in acceptance.get("snapshots", [])}
    blockers, incidentals = [], []

    if accepted and acceptance.get("accepted_by") == pr_author:
        return {"verdict": "no-go", "blockers": [{"reason": "PR author cannot accept their own baseline changes"}], "incidentals": []}

    for c in classifications:
        if c["category"] == "regression":
            blockers.append({**c, "reason": "regression"})
        elif c["category"] == "intentional" and c["snapshot"] not in accepted:
            blockers.append({**c, "reason": "intentional change without reviewer acceptance"})
        elif c["category"] == "incidental":
            incidentals.append(c)

    return {"verdict": "no-go" if blockers else "go", "blockers": blockers, "incidentals": incidentals}


def main(argv):
    import yaml  # available in CI

    pr_author = argv[argv.index("--pr-author") + 1]
    with open("visual-classifications.json") as fh:
        classifications = json.load(fh)
    try:
        with open(".visual-acceptance.yml") as fh:
            acceptance = yaml.safe_load(fh)
    except FileNotFoundError:
        acceptance = None

    result = decide(classifications, acceptance, pr_author)
    with open("visual-gate.json", "w") as fh:
        json.dump(result, fh, indent=2)
    print(f"Visual gate: {result['verdict'].upper()}")
    return 0 if result["verdict"] == "go" else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))

=============== FILE: tests/test_visual_gate.py ===============
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from visual_gate import decide  # noqa: E402

CHANGED = [{"snapshot": "checkout-desktop-1280", "engine": "playwright", "category": "intentional"}]


def test_unaccepted_intentional_change_blocks():
    assert decide(CHANGED, None, "author-a")["verdict"] == "no-go"


def test_reviewer_acceptance_lets_it_through():
    acc = {"accepted_by": "reviewer-b", "snapshots": [{"snapshot": "checkout-desktop-1280"}]}
    assert decide(CHANGED, acc, "author-a")["verdict"] == "go"


def test_author_cannot_accept_own_change():
    acc = {"accepted_by": "author-a", "snapshots": [{"snapshot": "checkout-desktop-1280"}]}
    assert decide(CHANGED, acc, "author-a")["verdict"] == "no-go"


def test_regression_blocks_even_when_listed():
    regression = [{"snapshot": "cart-mobile-375", "engine": "playwright", "category": "regression"}]
    acc = {"accepted_by": "reviewer-b", "snapshots": [{"snapshot": "cart-mobile-375"}]}
    assert decide(regression, acc, "author-a")["verdict"] == "no-go"

=============== FILE: .github/workflows/visual.yml ===============
name: visual

on:
  pull_request:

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
        run: python scripts/visual_gate.py --pr-author "${{ github.event.pull_request.user.login }}"

=============== FILE: .visual-acceptance.yml ===============
# As merged with PR 2291
pr: 2291
accepted_by: pixel-otter
accepted_at: 2026-12-11T16:05:00Z
snapshots:
  - snapshot: checkout-desktop-1280
    reason: "Button restyle per DS-402, approved in review"
  - snapshot: checkout-mobile-375
    reason: "Button restyle per DS-402, approved in review"

=============== FILE: docs/incident-2291.md ===============
# Incident 2291 - white-on-white "Place order" button

PR 2291 by `cart-wright`, merged 2026-12-11 17:20 by `cart-wright`.

Gate output on the last run of the PR:

    Visual gate: GO
    intentional + accepted: checkout-desktop-1280, checkout-mobile-375

PR reviews (`gh pr view 2291 --json reviews`):

    [{"author": {"login": "pixel-otter"}, "state": "APPROVED",
      "submittedAt": "2026-12-11T15:58:12Z",
      "body": "Code looks fine. Didn't open the screenshots, will trust the gate."}]

Commits on the PR branch that touched the acceptance file
(`git log --format='%h %an <%ae> %ad %s' origin/main..pr-2291 -- .visual-acceptance.yml`):

    7c1e9a2 cart-wright <40211873+cart-wright@users.noreply.github.com> Thu Dec 11 16:05:31 2026 add visual acceptance (approved by pixel-otter)

Classifier output for the PR: both checkout snapshots `intentional`, no other
changed snapshots.
