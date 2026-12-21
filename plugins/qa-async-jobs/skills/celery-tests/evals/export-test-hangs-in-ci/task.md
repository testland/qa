# Export task test hangs in CI

## Problem Description

`tests/test_exports.py::test_export_writes_csv` hangs in CI until the job is killed
at the 15-minute limit. CI has no Redis and no Celery worker. Locally it only
passes for people who have `docker compose up` running (Redis plus a worker), and
even then it's odd: the last assertion fails for some of us, and last week someone
found a real `exports/42/...` CSV in the dev bucket that came from this test.

I want the export tests to run in CI with no broker and no worker, and I also need a
test for the case where the account has no orders since the given date.

## Output Specification

Change the tests under `tests/` (add a `tests/conftest.py` if you need one). Do not
change the behaviour of `proj/exports.py`.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
celery[redis]==5.5.3
pytest==8.4.1

=============== FILE: proj/__init__.py ===============
# order exports service

=============== FILE: proj/celery_app.py ===============
import os

from celery import Celery

app = Celery(
    "proj",
    broker=os.environ.get("CELERY_BROKER_URL", "redis://localhost:6379/0"),
    backend=os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/1"),
    include=["proj.exports"],
)
app.conf.task_serializer = "json"
app.conf.result_serializer = "json"
app.conf.accept_content = ["json"]

=============== FILE: proj/exports.py ===============
from proj import repository, storage
from proj.celery_app import app


@app.task(bind=True, max_retries=3, acks_late=True)
def export_orders_csv(self, account_id, since):
    rows = repository.orders_since(account_id, since)
    if not rows:
        return {"status": "empty", "rows": 0, "key": None}
    key = f"exports/{account_id}/orders-since-{since}.csv"
    storage.put_csv(key, rows)
    return {"status": "ok", "rows": len(rows), "key": key}

=============== FILE: proj/repository.py ===============
import os

import psycopg


def orders_since(account_id, since):
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        cur = conn.execute(
            "select id, total_cents, created_at from orders where account_id = %s and created_at >= %s",
            (account_id, since),
        )
        return [dict(zip(("id", "total_cents", "created_at"), row)) for row in cur.fetchall()]

=============== FILE: proj/storage.py ===============
import csv
import io
import os

import boto3


def put_csv(key, rows):
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=list(rows[0].keys()))
    writer.writeheader()
    writer.writerows(rows)
    boto3.client("s3").put_object(Bucket=os.environ["EXPORT_BUCKET"], Key=key, Body=buf.getvalue())

=============== FILE: tests/test_exports.py ===============
from proj import repository, storage
from proj.exports import export_orders_csv


def test_export_writes_csv(monkeypatch):
    written = {}
    monkeypatch.setattr(repository, "orders_since", lambda account_id, since: [{"id": 1}, {"id": 2}])
    monkeypatch.setattr(storage, "put_csv", lambda key, rows: written.update({key: rows}))

    result = export_orders_csv.delay(42, "2026-11-01")

    assert result.get(timeout=30) == {
        "status": "ok",
        "rows": 2,
        "key": "exports/42/orders-since-2026-11-01.csv",
    }
    assert written["exports/42/orders-since-2026-11-01.csv"] == [{"id": 1}, {"id": 2}]

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements-dev.txt
      - run: pytest -q
