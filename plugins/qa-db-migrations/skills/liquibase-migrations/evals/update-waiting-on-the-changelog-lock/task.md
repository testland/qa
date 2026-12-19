# Release deploy stuck "Waiting for changelog lock" after the migration job timed out

## Problem Description

Tonight's release deploy creates a Kubernetes Job that runs `liquibase update`
and waits for it with `kubectl wait --timeout=30m`. The first attempt hit that
timeout at 02:40 and the pipeline marked the step failed; the pipeline's
automatic retry then created a second Job, which has been printing
"Waiting for changelog lock...." and has now failed with a lock exception.
Everything I collected is under `incident/`.

The on-call engineer's plan, from the channel:

> Lock is stale from the timed-out run. I'll run `liquibase release-locks`, then
> rerun the pipeline. While I'm at it I'll edit the backfill changeset in
> `2.11-order-totals.yaml` to update in batches of 50k so the rerun doesn't time
> out again, and bump the kubectl wait to 2h.

Before anyone touches production I want a written decision and a fix to the
pipeline so this cannot happen the same way again.

## Output Specification

- Write `docs/incidents/2026-12-19-changelog-lock.md`: what state production is
  in, what to do now (step by step, with the commands), and which parts of the
  on-call plan to follow or not, with reasons.
- Change `deploy/migrate-job.yaml` and/or `.github/workflows/release.yml` so a
  retry cannot run a second migration while one is still in flight.

## Input Files

Extract the following files before beginning.

=============== FILE: incident/job-1.log ===============
# pod db-migrate-4f2c1a9-7xk2p (job db-migrate-4f2c1a9), started 02:10:04
Liquibase Community 4.31.1 by Liquibase
Successfully acquired change log lock
Running Changeset: changelog/releases/2.11-order-totals.yaml::2.11-1::payments-team
  Columns total_cents(bigint) added to orders
ChangeSet changelog/releases/2.11-order-totals.yaml::2.11-1::payments-team ran successfully in 61ms
Running Changeset: changelog/releases/2.11-order-totals.yaml::2.11-2::payments-team

=============== FILE: incident/job-2.log ===============
# pod db-migrate-4f2c1a9-r2-q9wz8 (job db-migrate-4f2c1a9-r2), started 02:41:37
Liquibase Community 4.31.1 by Liquibase
Waiting for changelog lock....
Waiting for changelog lock....
Waiting for changelog lock....
ERROR: Exception Primary Class:  LockException
ERROR: Exception Primary Reason:  Could not acquire change log lock.  Currently locked by db-migrate-4f2c1a9-7xk2p (10.42.3.17) since 12/19/26, 2:10 AM

=============== FILE: incident/pipeline.log ===============
02:10:02 kubectl apply -f deploy/migrate-job.yaml   (job db-migrate-4f2c1a9)
02:10:03 kubectl wait --for=condition=complete job/db-migrate-4f2c1a9 --timeout=30m
02:40:03 error: timed out waiting for the condition on jobs/db-migrate-4f2c1a9
02:40:03 step "migrate" failed (attempt 1 of 2), retrying in 90s
02:41:35 kubectl apply (job db-migrate-4f2c1a9-r2)
02:41:36 kubectl wait --for=condition=complete job/db-migrate-4f2c1a9-r2 --timeout=30m

=============== FILE: incident/kubectl-get-pods.txt ===============
$ kubectl get pods -l app=db-migrate -o wide     # 03:22
NAME                          READY  STATUS   RESTARTS  AGE    IP
db-migrate-4f2c1a9-7xk2p      1/1    Running  0         72m    10.42.3.17
db-migrate-4f2c1a9-r2-q9wz8   0/1    Error    0         41m    10.42.5.9

=============== FILE: incident/pg-activity.txt ===============
-- 03:23, production
SELECT pid, client_addr, state, now() - query_start AS running_for, left(query, 60) AS query
FROM pg_stat_activity WHERE datname = 'shop' AND state <> 'idle';
  pid  | client_addr | state  | running_for |                           query
-------+-------------+--------+-------------+-----------------------------------------------------------
 48211 | 10.42.3.17  | active | 01:12:41    | UPDATE orders o SET total_cents = (SELECT sum(l.price_cents
 51022 | 10.42.0.4   | active | 00:00:00    | SELECT pid, client_addr, state, now() - query_start AS run

SELECT * FROM databasechangeloglock;
 id | locked |       lockgranted       |                lockedby
----+--------+-------------------------+-----------------------------------------
  1 | t      | 2026-12-19 02:10:04.812 | db-migrate-4f2c1a9-7xk2p (10.42.3.17)

=============== FILE: changelog/releases/2.11-order-totals.yaml ===============
databaseChangeLog:
  - changeSet:
      id: 2.11-1
      author: payments-team
      changes:
        - addColumn:
            tableName: orders
            columns:
              - column: { name: total_cents, type: bigint }
      rollback:
        - dropColumn: { tableName: orders, columnName: total_cents }
  - changeSet:
      id: 2.11-2
      author: payments-team
      changes:
        - sql:
            sql: UPDATE orders o SET total_cents = (SELECT sum(l.price_cents * l.quantity) FROM order_lines l WHERE l.order_id = o.id)
      rollback:
        - sql:
            sql: UPDATE orders SET total_cents = NULL

=============== FILE: deploy/migrate-job.yaml ===============
apiVersion: batch/v1
kind: Job
metadata:
  name: db-migrate-${SHORT_SHA}${RETRY_SUFFIX}
  labels: { app: db-migrate }
spec:
  backoffLimit: 0
  template:
    metadata:
      labels: { app: db-migrate }
    spec:
      restartPolicy: Never
      containers:
        - name: liquibase
          image: liquibase/liquibase:4.31.1
          args: ["--changelog-file=changelog/db.changelog-master.yaml", "update"]
          envFrom:
            - secretRef: { name: liquibase-prod }

=============== FILE: .github/workflows/release.yml ===============
name: release
on:
  push:
    tags: ["v*"]
jobs:
  migrate:
    runs-on: [self-hosted, prod-deployer]
    steps:
      - uses: actions/checkout@v4
      - uses: nick-fields/retry@v3
        with:
          max_attempts: 2
          retry_wait_seconds: 90
          timeout_minutes: 35
          command: ./deploy/run-migrate-job.sh
