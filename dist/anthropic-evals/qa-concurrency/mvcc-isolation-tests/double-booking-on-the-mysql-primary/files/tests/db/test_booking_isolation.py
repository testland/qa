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
