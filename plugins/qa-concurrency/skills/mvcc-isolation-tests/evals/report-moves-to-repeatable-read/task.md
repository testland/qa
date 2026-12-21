# Pin the daily report's isolation behaviour before we switch it to REPEATABLE READ

## Problem Description

The finance daily report (`reports/daily.py`) reads the order count and then the
revenue for a day in two queries. In November it published a count of 3 next to
the revenue of 4 orders, because an order committed between the two queries.
`tests/db/test_report_isolation.py` reproduces that at READ COMMITTED.

ADR-031 decides to run the report at REPEATABLE READ instead. Before we flip
`REPORT_ISOLATION` in production I want the test suite to pin down exactly what
our PostgreSQL 16 does for this report's queries at both levels, for every
anomaly the ADR's table lists, so that CI goes red if a driver upgrade, a pool
setting or a config change ever moves the report to a different level without
anyone noticing. If the tests show the ADR is wrong anywhere, correct the ADR.

There is no PostgreSQL on this machine; CI runs `tests/db/` against a
`postgres:16` service container with `TEST_DSN` set.

## Output Specification

- Extend `tests/db/test_report_isolation.py` (and `tests/db/conftest.py` if
  useful). Keep the existing test's scenario covered.
- Update `docs/ADR-031-report-isolation.md` where the tests contradict it.
- Do not change `reports/daily.py`.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .

=============== FILE: reports/daily.py ===============
import os

import psycopg
from psycopg import IsolationLevel

LEVELS = {
    "read committed": IsolationLevel.READ_COMMITTED,
    "repeatable read": IsolationLevel.REPEATABLE_READ,
}


def connect(dsn):
    conn = psycopg.connect(dsn)
    conn.isolation_level = LEVELS[os.environ.get("REPORT_ISOLATION", "read committed")]
    return conn


def daily_totals(conn, day):
    """Order count and revenue for one day, read in one transaction."""
    count = conn.execute(
        "SELECT count(*) FROM orders WHERE created_on = %s", (day,)).fetchone()[0]
    revenue = conn.execute(
        "SELECT coalesce(sum(amount_cents), 0) FROM orders WHERE created_on = %s",
        (day,)).fetchone()[0]
    conn.commit()
    return count, revenue

=============== FILE: tests/db/conftest.py ===============
import os

import psycopg
import pytest

DSN = os.environ.get("TEST_DSN", "dbname=test")
DAY = "2026-12-18"


@pytest.fixture(autouse=True)
def orders_table():
    with psycopg.connect(DSN, autocommit=True) as c:
        c.execute("DROP TABLE IF EXISTS orders")
        c.execute("CREATE TABLE orders (id serial PRIMARY KEY, "
                  "created_on date NOT NULL, amount_cents int NOT NULL)")
        c.execute("INSERT INTO orders (created_on, amount_cents) VALUES "
                  "(%s, 1000), (%s, 1000), (%s, 1000)", (DAY, DAY, DAY))
    yield

=============== FILE: tests/db/test_report_isolation.py ===============
import threading
import time

import psycopg
from psycopg import IsolationLevel

from tests.db.conftest import DAY, DSN

COUNT = "SELECT count(*) FROM orders WHERE created_on = %s"
REVENUE = "SELECT coalesce(sum(amount_cents), 0) FROM orders WHERE created_on = %s"


def insert_order_soon():
    time.sleep(0.2)
    with psycopg.connect(DSN, autocommit=True) as w:
        w.execute("INSERT INTO orders (created_on, amount_cents) VALUES (%s, 1500)", (DAY,))


def test_report_is_torn_under_read_committed():
    with psycopg.connect(DSN) as r:
        r.isolation_level = IsolationLevel.READ_COMMITTED
        count = r.execute(COUNT, (DAY,)).fetchone()[0]
        writer = threading.Thread(target=insert_order_soon)
        writer.start()
        time.sleep(0.5)
        revenue = r.execute(REVENUE, (DAY,)).fetchone()[0]
        r.commit()
        writer.join()
    assert (count, revenue) == (3, 4500)

=============== FILE: docs/ADR-031-report-isolation.md ===============
# ADR-031: run the finance daily report at REPEATABLE READ

Status: accepted, not yet deployed.

## Context

The report reads count and revenue in two statements. At READ COMMITTED each
statement sees the data committed when it starts, so the pair can disagree.

## What each level allows (from the SQL standard)

| Level           | Dirty read | Non-repeatable read | Phantom read |
|-----------------|------------|---------------------|--------------|
| Read committed  | no         | possible            | possible     |
| Repeatable read | no         | no                  | possible     |
| Serializable    | no         | no                  | no           |

## Decision

Run the report at REPEATABLE READ. Because phantoms are still possible at that
level, the report re-runs the count after the revenue query and retries (up to
3 times) when the two counts differ.
