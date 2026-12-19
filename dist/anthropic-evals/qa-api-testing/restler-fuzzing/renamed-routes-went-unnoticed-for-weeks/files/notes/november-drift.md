# November spec drift

- PR "task state cleanup" renamed `PATCH /tasks/{taskId}/state` to
  `PATCH /tasks/{taskId}/status` in the router. The spec still says `/state`.
- PR "archive via flag" removed `POST /projects/{projectId}/archive` and replaced
  it with a field on `PATCH /projects/{projectId}`. The spec still lists `/archive`.
- Both merged green. Fuzz-lean ran twice against staging afterwards
  (Nov 12, Nov 19). Both runs: 0 bugs. The two stale routes just returned 404 and
  the run carried on.
