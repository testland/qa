# main pipelines, 2026-11-03 to 2026-11-28 (30 pipelines)

## Job-level retries

e2e needed a job retry in 11 of 30 pipelines:
- 6 after "ERROR: Job failed (system failure)" - pod evicted or runner lost
  connection before the tests started or mid-run
- 5 after "ERROR: Job failed: exit code 1" - test failures; all 5 green on
  the retried job

unit needed a job retry in 3 of 30 pipelines, all after "exit code 1"; all 3
green on the retried job.

## Tests Playwright reported as flaky (failed, then passed on a retry)

| Test | Pipelines |
|---|---:|
| checkout > applies a voucher to the basket | 9 (until the 22 Nov fix) |
| search > suggestions appear while typing | 4 |
| account > avatar upload shows a preview | 2 |
