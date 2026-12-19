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
