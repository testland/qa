-- Panel: "Top failing" (last 14 days)
SELECT suite_name, test_name, COUNT(*) AS failures
FROM test_runs
WHERE status = 'failed'
  AND started_at >= NOW() - INTERVAL '14 days'
GROUP BY suite_name, test_name
ORDER BY failures DESC
LIMIT 10;
