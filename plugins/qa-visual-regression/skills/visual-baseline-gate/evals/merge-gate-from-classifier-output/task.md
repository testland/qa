# Turn the visual-diff classifier output into a merge decision

## Problem Description

Our `visual` workflow runs the Playwright screenshot checks, then a classifier
step that sorts every compared snapshot into a category (format in
`docs/classifier-output.md`). Reviewers sign off on intended changes by
committing `.visual-acceptance.yml` to the PR branch. Right now nothing reads
either file: the job is green whatever they say, and people merge on vibes.

I want a gate step at the end of the job that reads both files and decides.
Once it exists, branch protection will require this job, so it will be the only
thing standing between a visual regression and `main`.

Some context on the workflow as it is: the classifier occasionally runs out of
memory on very large diffs, which is why someone marked it
`continue-on-error` and made sure there is always a file for whatever reads it
next. Keep the classifier itself as it is.

## Output Specification

- Add `scripts/visual_gate.py`: a function that takes the parsed
  classifications and acceptance data and returns the decision, plus a `main()`
  that reads `visual-classifications.json` and `.visual-acceptance.yml`, writes
  `visual-gate.json` and `visual-gate.md`, and exits non-zero when the merge
  must be held.
- Add `tests/test_visual_gate.py` covering the decision. `python -m pytest`
  must pass with only the standard library and pytest (PyYAML is available in
  CI, not here, so import it inside `main()` only).
- Update `.github/workflows/visual.yml` to run the gate and keep its output.
- Note your decisions in `docs/visual-gate.md`.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/classifier-output.md ===============
# visual-classifications.json

Written by `scripts/classify_visual.py` when it finishes. A JSON array with one
record for every snapshot the Playwright run compared, including the ones that
did not change:

    {
      "snapshot": "checkout-desktop-1280",
      "engine": "playwright",
      "category": "unchanged | intentional | incidental | regression",
      "pattern": "anti-aliasing | font-bump | sub-pixel-drift | text-truncation | ... | null",
      "diff_url": "playwright-report/data/checkout-desktop-1280-diff.png"
    }

- unchanged: pixels match the baseline.
- intentional: changed, and the change matches a UI change in the same PR.
- incidental: changed, but only rendering noise (see `pattern`).
- regression: changed, and nothing in the PR explains it.

The suite currently compares 212 snapshots.

=============== FILE: .github/workflows/visual.yml ===============
name: visual

on:
  pull_request:

jobs:
  visual:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: npm ci && npx playwright install --with-deps chromium
      - run: pip install pyyaml pillow

      - name: Screenshot checks
        run: npx playwright test --project=visual || true

      - name: Default classifier output
        run: echo '[]' > visual-classifications.json

      - name: Classify diffs
        continue-on-error: true
        run: python scripts/classify_visual.py playwright-report/ > visual-classifications.json

=============== FILE: .visual-acceptance.yml ===============
# Committed by a reviewer during review of the PR. Lists intended changes.
pr: 3120
accepted_by: grid-lead
accepted_at: 2026-12-15T10:42:00Z
snapshots:
  - snapshot: checkout-desktop-1280
    reason: "New order summary layout per design ticket DS-311"

=============== FILE: samples/pr-3120-classifications.json ===============
[
  {"snapshot": "checkout-desktop-1280", "engine": "playwright", "category": "intentional", "pattern": null, "diff_url": "playwright-report/data/checkout-desktop-1280-diff.png"},
  {"snapshot": "checkout-mobile-375", "engine": "playwright", "category": "intentional", "pattern": null, "diff_url": "playwright-report/data/checkout-mobile-375-diff.png"},
  {"snapshot": "cart-desktop-1280", "engine": "playwright", "category": "incidental", "pattern": "anti-aliasing", "diff_url": "playwright-report/data/cart-desktop-1280-diff.png"},
  {"snapshot": "account-desktop-1280", "engine": "playwright", "category": "regression", "pattern": "text-truncation", "diff_url": "playwright-report/data/account-desktop-1280-diff.png"},
  {"snapshot": "home-desktop-1280", "engine": "playwright", "category": "unchanged", "pattern": null, "diff_url": null}
]

=============== FILE: samples/run-5530-log.txt ===============
Run python scripts/classify_visual.py playwright-report/ > visual-classifications.json
Traceback (most recent call last):
  File "scripts/classify_visual.py", line 88, in <module>
    main()
  File "scripts/classify_visual.py", line 71, in main
    diff = load_diff(path)
MemoryError
Error: Process completed with exit code 1.
(continue-on-error: step outcome failure, conclusion success)

=============== FILE: scripts/acceptance.py ===============
"""Helpers for .visual-acceptance.yml (already parsed into a dict)."""


def accepted_snapshots(doc):
    """Return the set of snapshot names a reviewer accepted."""
    if not doc:
        return set()
    return {entry["snapshot"] for entry in doc.get("snapshots", []) if entry.get("snapshot")}

=============== FILE: tests/test_acceptance.py ===============
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from acceptance import accepted_snapshots  # noqa: E402


def test_names_are_collected():
    doc = {"snapshots": [{"snapshot": "a", "reason": "x"}, {"snapshot": "b", "reason": "y"}]}
    assert accepted_snapshots(doc) == {"a", "b"}


def test_missing_file_means_nothing_accepted():
    assert accepted_snapshots(None) == set()
