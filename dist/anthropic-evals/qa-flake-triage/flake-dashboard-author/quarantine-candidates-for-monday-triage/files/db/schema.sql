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
