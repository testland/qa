# PR 3388 - failing snapshots

| Snapshot | Pixels differing | What the diff image shows |
|----------|-----------------:|---------------------------|
| dashboard-1280.png | 18,412 | All six widget cards are grey placeholder blocks in the actual image; the baseline has numbers and charts. |
| activity-1280.png | 2,106 | Only the right-hand column of the feed: "3 minutes ago" in the baseline, "4 minutes ago" in the actual, and so on down the list. |
| home-hero-1280.png | 9,870 | The hero carousel shows slide 2 sliding in from the right; the baseline shows slide 1. The carousel advances with a CSS transition every 4 s. |
| settings-1280.png | 141 | One-pixel fringes on the edges of headings and labels; nothing moved. |
| button-states.png | 384 | All four corners of every button in the matrix; corners look slightly rounder in the actual. |

Lockfile changes in the PR (excerpt):

    @acme/design-tokens   4.2.0 -> 4.3.0   (pulled in by @acme/ui ^9.1)
    eslint                9.31.0 -> 9.36.0
    typescript            5.8.3 -> 5.9.2

@acme/design-tokens 4.3.0 changelog: "radius-sm raised from 4px to 6px to
match the 2027 brand refresh."

CI runner image moved from ubuntu-24.04 (20261124) to ubuntu-24.04 (20261208),
which updated the system font packages.
