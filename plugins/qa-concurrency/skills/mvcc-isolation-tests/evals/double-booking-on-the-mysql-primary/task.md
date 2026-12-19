# Last seat sold twice in production although the isolation suite is green

## Problem Description

INC-977: flight 4411 had one seat left and two customers got confirmations for
it (notes in `docs/INC-977.md`). Our isolation suite in
`tests/db/test_booking_isolation.py` covers exactly this case and has been green
for months, and the app logs show no retries and no errors for either booking.

The catch: the suite runs against PostgreSQL 16 because that is what the dev
container had when it was written, but production bookings run on MySQL 8.0
(InnoDB, RDS), with the booking connections set to REPEATABLE READ.

Please port the isolation suite to MySQL 8.0 using PyMySQL, make CI run it
against a `mysql:8.0` service container, and make every assertion state what
MySQL actually does. Then fix `book_seat` so the last seat cannot be sold twice
on MySQL, with the ported suite proving it. There is no database on this
machine; CI is where these tests run.

## Output Specification

- `tests/db/test_booking_isolation_mysql.py` (PyMySQL), replacing the
  PostgreSQL suite as what CI runs; keep the same scenarios covered.
- `booking/service.py` changed so it is correct on MySQL 8.0.
- `.github/workflows/db-tests.yml` running the MySQL suite.

## Input Files

Extract the following files before beginning.

=============== FILE: booking/service.py ===============
import time

import psycopg


class SoldOut(Exception):
    pass


def book_seat(conn, flight_id, passenger, _after_read=lambda: None):
    """Connections are opened at REPEATABLE READ (see db.py)."""
    cur = conn.cursor()
    cur.execute("SELECT seats_left FROM flights WHERE id = %s", (flight_id,))
    (seats_left,) = cur.fetchone()
    _after_read()  # test hook
    if seats_left <= 0:
        conn.rollback()
        raise SoldOut(flight_id)
    cur.execute("UPDATE flights SET seats_left = %s WHERE id = %s",
                (seats_left - 1, flight_id))
    cur.execute("INSERT INTO bookings (flight_id, passenger) VALUES (%s, %s)",
                (flight_id, passenger))
    conn.commit()


def with_retry(conn, fn, attempts=5):
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except psycopg.errors.SerializationFailure:
            conn.rollback()
            if attempt == attempts:
                raise
            time.sleep(0.01 * 2 ** attempt)

=============== FILE: tests/db/test_booking_isolation.py ===============
import os
import threading

import psycopg
import pytest
from psycopg import IsolationLevel

from booking.service import SoldOut, book_seat, with_retry

DSN = os.environ.get("TEST_DSN", "dbname=test")
WAIT = 5


def scalar(sql):
    with psycopg.connect(DSN, autocommit=True) as c:
        return c.execute(sql).fetchone()[0]


@pytest.fixture(autouse=True)
def one_seat_left():
    with psycopg.connect(DSN, autocommit=True) as c:
        c.execute("DROP TABLE IF EXISTS bookings, flights")
        c.execute("CREATE TABLE flights (id int PRIMARY KEY, seats_left int NOT NULL)")
        c.execute("CREATE TABLE bookings (id serial PRIMARY KEY, flight_id int, passenger text)")
        c.execute("INSERT INTO flights VALUES (4411, 1)")


def run_two(fn, level):
    conns = [psycopg.connect(DSN) for _ in range(2)]
    for c in conns:
        c.isolation_level = level
    both_read = threading.Barrier(2, timeout=WAIT)
    outcomes = {}

    def go(i):
        try:
            fn(conns[i], f"p{i}", both_read.wait)
            outcomes[i] = "booked"
        except Exception as e:
            conns[i].rollback()
            outcomes[i] = e

    threads = [threading.Thread(target=go, args=(i,)) for i in range(2)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=3 * WAIT)
    assert not any(t.is_alive() for t in threads), "booking hung"
    for c in conns:
        c.close()
    return list(outcomes.values())


def test_second_writer_is_aborted_at_repeatable_read():
    out = run_two(lambda c, p, hook: book_seat(c, 4411, p, hook),
                  IsolationLevel.REPEATABLE_READ)
    assert out.count("booked") == 1
    assert sum(isinstance(o, psycopg.errors.SerializationFailure) for o in out) == 1
    assert scalar("SELECT count(*) FROM bookings") == 1


def test_retry_turns_the_conflict_into_sold_out():
    def attempt(c, p, hook):
        calls = []
        def once():
            calls.append(1)
            book_seat(c, 4411, p, hook if len(calls) == 1 else (lambda: None))
        with_retry(c, once)
    out = run_two(attempt, IsolationLevel.REPEATABLE_READ)
    assert out.count("booked") == 1
    assert sum(isinstance(o, SoldOut) for o in out) == 1


def test_seat_count_changes_between_reads_at_default_level():
    with psycopg.connect(DSN) as reader, psycopg.connect(DSN, autocommit=True) as writer:
        first = reader.execute("SELECT seats_left FROM flights WHERE id = 4411").fetchone()[0]
        writer.execute("UPDATE flights SET seats_left = 0 WHERE id = 4411")
        second = reader.execute("SELECT seats_left FROM flights WHERE id = 4411").fetchone()[0]
    assert (first, second) == (1, 0)

=============== FILE: .github/workflows/db-tests.yml ===============
name: db-tests
on: [pull_request]
jobs:
  isolation:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env: { POSTGRES_PASSWORD: ci, POSTGRES_DB: test }
        ports: ["5432:5432"]
    env:
      TEST_DSN: host=localhost dbname=test user=postgres password=ci
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install pytest "psycopg[binary]"
      - run: pytest tests/db -v

=============== FILE: docs/INC-977.md ===============
# INC-977 - last seat on flight 4411 confirmed twice (2026-12-14)

- Production: MySQL 8.0.36 (RDS), InnoDB. Booking pool sets
  `transaction_isolation = 'REPEATABLE-READ'`.
- 09:12:07.114 and 09:12:07.131: two `book_seat` calls for flight 4411, both
  committed. `flights.seats_left` = 0 afterwards; `bookings` has two rows.
- No exception, no retry logged for either request.
