# Write up last night's API fuzzing findings as tickets

## Problem Description

Last night's fuzz-lean run against staging produced five bug buckets. The PM
wants tickets in the tracker this afternoon. I've listed what is in the results
directory and summarised what each bucket file shows in
`fuzz-results/2026-12-18/summary.md`. Our previous triage notes are in
`fuzz-results/triage-log.md`.

I don't need code changes. I need the ticket text.

## Output Specification

`tickets.md` with one entry per bucket: title, priority, status, repro steps,
evidence. The PM will paste the entries into the tracker as they are, so anything
that should not be filed yet, or not filed at all, has to say so in the entry.

## Input Files

Extract the following files before beginning.

=============== FILE: fuzz-results/2026-12-18/summary.md ===============
# fuzz-lean, staging, started 2026-12-18 02:05 UTC, finished 02:49 UTC

Results directory: `FuzzLean/RestlerResults/experiment4417/`

    bug_buckets/
      bug_buckets.txt
      PayloadBodyChecker_500_1.txt
      PayloadBodyChecker_500_1.replay.txt
      UseAfterFreeChecker_20x_1.txt
      UseAfterFreeChecker_20x_1.replay.txt
      main_driver_500_1.txt
      main_driver_500_1.replay.txt
      main_driver_500_2.txt
      main_driver_500_2.replay.txt
      InvalidDynamicObjectChecker_20x_1.txt
      InvalidDynamicObjectChecker_20x_1.replay.txt

What each bucket shows (my reading of the .txt files):

1. PayloadBodyChecker_500_1: `POST /projects` with body `{"name": 0}` returned
   500, body `{"error":"TypeError: name.trim is not a function"}`.
2. UseAfterFreeChecker_20x_1: `DELETE /tasks/{taskId}` returned 204, then
   `GET /tasks/{taskId}` for the same id returned 200 with the full task.
3. main_driver_500_1: `GET /projects/{projectId}/tasks` returned 500 at 02:41,
   body `{"error":"remaining connection slots are reserved for non-replication superuser connections"}`.
4. main_driver_500_2: `PATCH /projects/{projectId}` with `{"ownerId": null}`
   returned 500, body `{"error":"null value in column \"owner_id\" violates not-null constraint"}`.
5. InvalidDynamicObjectChecker_20x_1: `GET /projects/{projectId}?injected_query_string=123`
   returned 200.

=============== FILE: fuzz-results/triage-log.md ===============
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
