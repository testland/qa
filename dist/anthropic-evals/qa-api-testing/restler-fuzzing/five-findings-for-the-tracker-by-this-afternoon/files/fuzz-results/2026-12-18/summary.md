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
