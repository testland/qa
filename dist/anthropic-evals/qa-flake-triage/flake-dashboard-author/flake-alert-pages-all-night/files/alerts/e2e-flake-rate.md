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
