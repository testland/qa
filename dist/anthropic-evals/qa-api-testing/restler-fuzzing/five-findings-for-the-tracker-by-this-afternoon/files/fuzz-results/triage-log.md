# Fuzzing triage log

## 2026-11-21 run
- Filed 6 tickets straight from the bucket list. 2 were closed "cannot
  reproduce" by the platform team a week later: both were 500s on reads during
  the staging database backup, which runs 02:30-03:00 UTC every night.

## Waivers
- W-3 (2026-11-24): InvalidDynamicObjectChecker 20x on GET routes with an
  unknown query string. The framework ignores unknown query parameters by
  design. Accepted; do not re-file.

## Priority policy
- P1: data loss or corruption, security, crash on valid input.
- P2: crash or 500 on invalid input, wrong status code.
- Nothing from the fuzzer goes into the backlog without a priority or a waiver.
