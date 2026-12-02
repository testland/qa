# Add a "quarantine candidates" panel query and bring the list to Monday triage

## Problem Description

We agreed in retro that any E2E test flaking at 5% or worse over the last
14 days goes on the quarantine-candidates list, and that the list should live
on the reliability dashboard next to the existing "Top failing" panel instead
of being rebuilt by hand every week.

Our CI writes one row per test per CI run into `test_runs` (schema below).
We deploy main once a day and PR builds run all day, so most tests get a few
hundred runs in two weeks.

I need two things before Monday: the SQL for the new panel, and the actual
list for the last 14 days so I can bring it to triage. Postgres is not
reachable from where you are working, so I exported per-test status counts for
the window, 2026-11-17 to 2026-11-30, to a CSV.

## Output Specification

1. `dashboards/queries/quarantine_candidates.sql`: a Postgres query against
   `test_runs` for the panel, returning one row per candidate with the numbers
   behind it.
2. `reports/quarantine-candidates-2026-11-30.md`: the candidate list for the
   window, computed from the CSV, with the numbers for each test, ordered
   worst first.

Leave `top_failing.sql` as it is.

## Input Files

Extract the following files before beginning.

=============== FILE: db/schema.sql ===============
CREATE TABLE test_runs (
  run_id       TEXT        NOT NULL,  -- CI run id
  suite_name   TEXT        NOT NULL,
  test_name    TEXT        NOT NULL,
  status       TEXT        NOT NULL,  -- 'passed' | 'failed' | 'flaky' | 'skipped'
                                      -- 'flaky': failed, then passed on retry in the same CI run
                                      -- 'failed': failed on every attempt in the CI run
  duration_ms  INTEGER     NOT NULL,
  branch       TEXT,
  commit_sha   TEXT,
  started_at   TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (run_id, suite_name, test_name)
);

=============== FILE: dashboards/queries/top_failing.sql ===============
-- Panel: "Top failing" (last 14 days)
SELECT suite_name, test_name, COUNT(*) AS failures
FROM test_runs
WHERE status = 'failed'
  AND started_at >= NOW() - INTERVAL '14 days'
GROUP BY suite_name, test_name
ORDER BY failures DESC
LIMIT 10;

=============== FILE: exports/status-counts-2026-11-17_2026-11-30.csv ===============
suite_name,test_name,passed,failed,flaky,skipped
checkout,applies saved card,241,2,19,0
invoices,downloads the PDF for a paid invoice,104,1,8,0
search,filters persist after reload,230,3,14,0
login,remembers this device,890,29,2,0
reports,exports CSV with 10k rows,1,0,2,0
profile,uploads avatar,4,0,2,0
cart,updates quantity,255,0,4,0
admin,bulk deletes users,58,0,5,0
onboarding,tour can be dismissed,140,0,0,0
settings,changes timezone,79,1,3,0

=============== FILE: notes/retro-2026-11-26.md ===============
## Flaky tests (action items)

- Quarantine candidates: anything at 5% or worse over 14 days.
- Put the list on the reliability dashboard, next to "Top failing".
- Triage the list every Monday; owners pick up their candidates.
- New tests land all the time (reports export and avatar upload went in
  this week), so expect the list to change.
