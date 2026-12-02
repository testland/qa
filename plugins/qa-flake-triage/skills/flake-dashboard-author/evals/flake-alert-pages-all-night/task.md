# The flake-rate alert paged on-call nine times overnight for one test

## Problem Description

We have a Grafana-managed alert on per-test flake rate, the 14-day rolling
number from the reliability dashboard. Last night it paged the E2E on-call
nine times between 23:00 and 07:00, every time for
`checkout › applies saved card`. The test did not get worse overnight: its
rate has been sitting right around 5% for two days and the alert fires and
resolves every time the number ticks across the line.

I do not want to lose the alert. A test that sits at 5% is exactly what it is
there to catch, and the person who suggested "just bump it to 8%" was told no.
But on-call cannot be woken up every half hour by a number that is not moving.

We keep the rule definition in the repo and click it into Grafana (11.4) from
that doc, and the dashboard panel JSON is in the repo too.

## Output Specification

1. Update `alerts/e2e-flake-rate.md` with the corrected rule, field by field as
   it is entered in Grafana, plus a short note explaining why each change stops
   last night's pattern.
2. Update `dashboards/flake-panel.json` so the panel shows the same lines the
   alert works from.

## Input Files

Extract the following files before beginning.

=============== FILE: alerts/e2e-flake-rate.md ===============
# Alert rule: E2E per-test flake rate

Grafana-managed rule. Folder `QA`, evaluation group `e2e`, evaluated every 1m.

## Queries and expressions

- **A** (Postgres `qa-metrics`): per-test flake rate over 14 days, tests with
  at least 20 runs in the window.
  ```sql
  SELECT NOW() AS time, test_name AS metric,
         ROUND(100.0 * SUM(CASE WHEN status IN ('failed','flaky') THEN 1 ELSE 0 END)
               / COUNT(*), 2) AS value
  FROM test_runs
  WHERE started_at >= NOW() - INTERVAL '14 days'
  GROUP BY test_name
  HAVING COUNT(*) >= 20
  ```
- **B** Reduce: function `Last`, input `A`.
- **C** Threshold: input `B`, `IS ABOVE 5`. Alert condition: `C`.

## Evaluation behaviour

- Pending period: `0s`
- Keep firing for: `0s`

## Notifications

- Contact point: `e2e-oncall` (pages the on-call phone)
- Summary: `{{ $labels.metric }} flake rate {{ $values.B }}% (14 days)`

=============== FILE: alerts/state-history-2026-11-29.csv ===============
time,metric,value,state
2026-11-29T23:04,checkout applies saved card,5.04,Alerting
2026-11-29T23:31,checkout applies saved card,4.98,Normal
2026-11-29T23:52,checkout applies saved card,5.02,Alerting
2026-11-30T00:26,checkout applies saved card,4.96,Normal
2026-11-30T00:58,checkout applies saved card,5.05,Alerting
2026-11-30T01:20,checkout applies saved card,4.99,Normal
2026-11-30T01:47,checkout applies saved card,5.01,Alerting
2026-11-30T02:31,checkout applies saved card,4.97,Normal
2026-11-30T02:55,checkout applies saved card,5.03,Alerting
2026-11-30T03:40,checkout applies saved card,4.95,Normal
2026-11-30T04:02,checkout applies saved card,5.06,Alerting
2026-11-30T04:36,checkout applies saved card,4.98,Normal
2026-11-30T05:09,checkout applies saved card,5.02,Alerting
2026-11-30T05:44,checkout applies saved card,4.94,Normal
2026-11-30T06:10,checkout applies saved card,5.04,Alerting
2026-11-30T06:38,checkout applies saved card,4.99,Normal
2026-11-30T06:59,checkout applies saved card,5.07,Alerting

=============== FILE: dashboards/flake-panel.json ===============
{
  "type": "timeseries",
  "title": "Flake rate per test (14-day rolling)",
  "datasource": { "type": "grafana-postgresql-datasource", "uid": "qa-metrics" },
  "fieldConfig": {
    "defaults": {
      "unit": "percent",
      "thresholds": {
        "mode": "absolute",
        "steps": [
          { "color": "green", "value": null },
          { "color": "red", "value": 5 }
        ]
      },
      "custom": { "thresholdsStyle": { "mode": "line" } }
    },
    "overrides": []
  },
  "options": { "legend": { "displayMode": "table", "calcs": ["lastNotNull", "max"] } }
}
