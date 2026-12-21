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
