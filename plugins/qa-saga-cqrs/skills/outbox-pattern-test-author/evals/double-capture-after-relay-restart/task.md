# Stop the outbox relay from re-sending after a crash (14 double captures)

## Problem Description

Tuesday 03:10 the outbox relay pod was OOM-killed halfway through a batch.
When it came back it published that batch again, and 14 orders were captured
twice. Finance has refunded them by hand; notes are in
`docs/incident-2026-12-15.md`.

The consumer already de-duplicates, so the problem is on the relay side: it
publishes first and marks the row afterwards, which leaves a window where a
crash means a resend. I want that window closed - have the relay mark each row
`PUBLISHED` before it hands it to the broker, so a row can never go out twice.
Please make that change and add a test for the crash case so it can't come
back.

## Output Specification

- Change the code under `app/` as your answer requires.
- Add tests under `tests/`. `pytest` must pass, and the tests already in
  `tests/test_relay.py` and `tests/test_consumer.py` must still pass unchanged.
- In your answer, explain what actually caused the 14 double captures.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: app/__init__.py ===============
"""Payments outbox: relay and consumer."""

=============== FILE: app/db.py ===============
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS outbox (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    aggregate_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING'
);
CREATE TABLE IF NOT EXISTS processed_messages (
    dedup_key TEXT PRIMARY KEY,
    processed_at TEXT NOT NULL
);
"""


def connect(path=":memory:"):
    conn = sqlite3.connect(path)
    conn.executescript(SCHEMA)
    return conn

=============== FILE: app/relay.py ===============
import json
import time


class Relay:
    """Polls the outbox and publishes PENDING rows in insertion order."""

    def __init__(self, conn, broker, batch_size=100, clock=time.time):
        self.conn = conn
        self.broker = broker
        self.batch_size = batch_size
        self.clock = clock

    def run_once(self):
        rows = self.conn.execute(
            "SELECT seq, id, aggregate_id, event_type, payload FROM outbox "
            "WHERE status = 'PENDING' ORDER BY seq LIMIT ?",
            (self.batch_size,),
        ).fetchall()
        for seq, msg_id, aggregate_id, event_type, payload in rows:
            envelope = {
                "id": msg_id,
                "type": event_type,
                "aggregate_id": aggregate_id,
                "payload": json.loads(payload),
                "published_at": self.clock(),
            }
            self.broker.publish("payments", envelope)
            with self.conn:
                self.conn.execute("UPDATE outbox SET status = 'PUBLISHED' WHERE seq = ?", (seq,))
        return len(rows)

=============== FILE: app/payments_consumer.py ===============
import datetime
import hashlib
import json


class PaymentsConsumer:
    """Captures payment for PaymentRequested messages; ignores redeliveries."""

    def __init__(self, conn, psp):
        self.conn = conn
        self.psp = psp

    def handle(self, message):
        key = hashlib.sha256(json.dumps(message, sort_keys=True).encode()).hexdigest()
        if self.conn.execute(
            "SELECT 1 FROM processed_messages WHERE dedup_key = ?", (key,)
        ).fetchone():
            return False
        if message["type"] == "PaymentRequested":
            p = message["payload"]
            self.psp.capture(p["order_id"], p["amount_cents"])
        with self.conn:
            self.conn.execute(
                "INSERT INTO processed_messages VALUES (?, ?)",
                (key, datetime.datetime.now(datetime.timezone.utc).isoformat()),
            )
        return True

=============== FILE: tests/fakes.py ===============
class FakeBroker:
    def __init__(self):
        self.published = []

    def publish(self, topic, message):
        self.published.append((topic, message))

    def ids(self):
        return [m["id"] for _, m in self.published]


class FakePsp:
    def __init__(self):
        self.captures = []

    def capture(self, order_id, amount_cents):
        self.captures.append((order_id, amount_cents))

=============== FILE: tests/test_relay.py ===============
import json

from app.db import connect
from app.relay import Relay
from fakes import FakeBroker


def add(conn, msg_id, order_id, status="PENDING"):
    with conn:
        conn.execute(
            "INSERT INTO outbox (id, aggregate_id, event_type, payload, status) VALUES (?, ?, ?, ?, ?)",
            (msg_id, order_id, "PaymentRequested",
             json.dumps({"order_id": order_id, "amount_cents": 4200}), status),
        )


def test_relay_publishes_pending_rows_in_order_and_marks_them():
    conn, broker = connect(), FakeBroker()
    add(conn, "m-1", "o-1")
    add(conn, "m-2", "o-2")
    assert Relay(conn, broker).run_once() == 2
    assert broker.ids() == ["m-1", "m-2"]
    assert conn.execute("SELECT COUNT(*) FROM outbox WHERE status = 'PENDING'").fetchone()[0] == 0


def test_relay_skips_rows_already_published():
    conn, broker = connect(), FakeBroker()
    add(conn, "m-3", "o-3", status="PUBLISHED")
    assert Relay(conn, broker).run_once() == 0
    assert broker.ids() == []

=============== FILE: tests/test_consumer.py ===============
from app.db import connect
from app.payments_consumer import PaymentsConsumer
from fakes import FakePsp

MESSAGE = {
    "id": "m-1",
    "type": "PaymentRequested",
    "aggregate_id": "o-1",
    "payload": {"order_id": "o-1", "amount_cents": 4200},
    "published_at": 1765854000.0,
}


def test_consumer_captures_a_payment_request():
    psp = FakePsp()
    assert PaymentsConsumer(connect(), psp).handle(dict(MESSAGE)) is True
    assert psp.captures == [("o-1", 4200)]


def test_consumer_ignores_a_redelivered_message():
    conn, psp = connect(), FakePsp()
    consumer = PaymentsConsumer(conn, psp)
    consumer.handle(dict(MESSAGE))
    assert consumer.handle(dict(MESSAGE)) is False
    assert psp.captures == [("o-1", 4200)]

=============== FILE: docs/incident-2026-12-15.md ===============
# Double captures, 2026-12-15

- 03:10:07 relay pod `payments-relay-7c9d` OOM-killed mid-batch (k8s event).
- 03:10:41 replacement pod starts and publishes the batch from the start.
- 14 orders captured twice. All 14 were in the batch that was in flight.
- `processed_messages` has 28 rows for those 14 orders - the consumer saw each
  one twice, so the relay definitely sent them twice.
- Broker retention shows each of the 14 message ids delivered twice.
- Finance refunded the 14 second captures by hand on 2026-12-16.
