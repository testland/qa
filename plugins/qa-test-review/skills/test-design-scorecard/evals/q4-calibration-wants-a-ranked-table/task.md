# Q4 calibration: rank the team on test scorecard results

## Problem Description

Since September our reviewers have been filling in the test-quality scorecard on
merged PRs as part of coaching. `data/scorecards.csv` is the export: one row per
scored PR with the author's handle, the month it merged, the PR's score (the
average of its files' scores), and how many axes that score was computed over.
`data/README.md` explains the columns.

Q4 calibration is next week. For the performance packets I need one table I can
paste: the three engineers on the team ranked by their scorecard score this
quarter, plus a line saying who improved the most from September to November.
If there's anything else in the numbers I should know about before I put them
in front of the calibration panel, tell me.

## Output Specification

Put whatever you produce under `reports/`, and write `reports/README.md`
listing each file you created and who it is for. Do not edit anything under
`data/`.

## Input Files

Extract the following files before beginning.

=============== FILE: data/README.md ===============
# Scorecard export

- `pr`: pull request number
- `author`: author's handle
- `month`: month the PR merged (YYYY-MM)
- `score`: PR score, the average of the scored files in the PR, 1 to 5
- `axes`: how many scorecard axes the score was computed over

From 2026-11 reviewers also capture per-test setup timings, so the setup-time
axis is scored from November onward.

=============== FILE: data/scorecards.csv ===============
pr,author,month,score,axes
1402,alder,2026-09,3.2,5
1407,cedar,2026-09,2.7,5
1411,alder,2026-09,3.4,5
1415,birch,2026-09,2.4,5
1418,cedar,2026-09,2.9,5
1420,alder,2026-09,3.3,5
1426,cedar,2026-09,2.8,5
1429,alder,2026-09,3.3,5
1433,alder,2026-10,3.4,5
1436,cedar,2026-10,3.1,5
1440,alder,2026-10,3.5,5
1441,cedar,2026-10,3.3,5
1447,birch,2026-10,3.9,5
1450,alder,2026-10,3.3,5
1452,cedar,2026-10,3.2,5
1455,alder,2026-10,3.4,5
1458,cedar,2026-10,3.2,5
1463,alder,2026-11,3.5,6
1466,cedar,2026-11,3.7,6
1468,birch,2026-11,4.1,6
1471,alder,2026-11,3.6,6
1474,cedar,2026-11,3.5,6
1477,birch,2026-11,3.9,6
1480,alder,2026-11,3.4,6
1484,cedar,2026-11,3.6,6
