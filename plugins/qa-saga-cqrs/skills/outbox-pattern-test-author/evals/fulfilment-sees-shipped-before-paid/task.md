# Fulfilment keeps receiving OrderShipped before OrderPaid

## Problem Description

The fulfilment team says that a few times a day they get `OrderShipped` for an
order before its `OrderPaid`. Their consumer drops shipping events for unpaid
orders, so those orders sit in "awaiting payment" until someone notices. Their
write-up is in `docs/fulfilment-report.md`.

Their theory is that the broker reorders messages under load, and they want to
add a resequencing buffer on their side that holds `OrderShipped` until the
matching `OrderPaid` turns up. Before we agree to that, I want tests that pin
down where the reordering actually happens, and a fix on whichever side it
really belongs.

All our order events go out through the outbox in `app/`; the relay runs as
configured in `deploy/relay.yaml`.

## Output Specification

- Add tests under `tests/`. `pytest` must pass, and the tests already in
  `tests/test_relay.py` must still pass unchanged.
- Change anything under `app/` or `deploy/` your answer requires.
- In your answer, say where the reordering comes from and whether fulfilment
  should build their buffer.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: app/__init__.py ===============
"""Order events outbox."""

=============== FILE: app/db.py ===============
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS outbox (
    id TEXT PRIMARY KEY,
    aggregate_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING'
);
"""


def connect(path=":memory:"):
    conn = sqlite3.connect(path)
    conn.executescript(SCHEMA)
    return conn

=============== FILE: app/outbox.py ===============
import json
import uuid


def add(conn, aggregate_id, event_type, payload):
    """Call inside the caller's transaction, next to the business write."""
    event_id = uuid.uuid4().hex
    conn.execute(
        "INSERT INTO outbox (id, aggregate_id, event_type, payload) VALUES (?, ?, ?, ?)",
        (event_id, aggregate_id, event_type, json.dumps(payload)),
    )
    return event_id

=============== FILE: app/relay.py ===============
import json


class Relay:
    def __init__(self, conn, broker, batch_size=100):
        self.conn = conn
        self.broker = broker
        self.batch_size = batch_size

    def run_once(self):
        rows = self.conn.execute(
            "SELECT id, aggregate_id, event_type, payload FROM outbox "
            "WHERE status = 'PENDING' ORDER BY id LIMIT ?",
            (self.batch_size,),
        ).fetchall()
        for event_id, aggregate_id, event_type, payload in rows:
            self.broker.publish(
                "orders",
                key=aggregate_id,
                message={"id": event_id, "type": event_type, "payload": json.loads(payload)},
            )
            with self.conn:
                self.conn.execute("UPDATE outbox SET status = 'PUBLISHED' WHERE id = ?", (event_id,))
        return len(rows)

=============== FILE: tests/fakes.py ===============
class FakeBroker:
    def __init__(self):
        self.published = []

    def publish(self, topic, key, message):
        self.published.append((topic, key, message))

    def types_for(self, key):
        return [m["type"] for _, k, m in self.published if k == key]

=============== FILE: tests/test_relay.py ===============
from app import outbox
from app.db import connect
from app.relay import Relay
from fakes import FakeBroker


def test_relay_publishes_pending_events_keyed_by_order():
    conn, broker = connect(), FakeBroker()
    with conn:
        outbox.add(conn, "o-1", "OrderPaid", {"order_id": "o-1"})
        outbox.add(conn, "o-2", "OrderPaid", {"order_id": "o-2"})
    assert Relay(conn, broker).run_once() == 2
    assert broker.types_for("o-1") == ["OrderPaid"]
    assert broker.types_for("o-2") == ["OrderPaid"]


def test_relay_marks_what_it_published():
    conn, broker = connect(), FakeBroker()
    with conn:
        outbox.add(conn, "o-3", "OrderPaid", {"order_id": "o-3"})
    Relay(conn, broker).run_once()
    assert Relay(conn, broker).run_once() == 0

=============== FILE: deploy/relay.yaml ===============
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-outbox-relay
spec:
  replicas: 2
  selector:
    matchLabels:
      app: orders-outbox-relay
  template:
    metadata:
      labels:
        app: orders-outbox-relay
    spec:
      containers:
        - name: relay
          image: registry.internal/orders-outbox-relay:4.3.1
          env:
            - name: RELAY_BATCH_SIZE
              value: "100"
            - name: RELAY_POLL_INTERVAL_MS
              value: "2000"

=============== FILE: docs/fulfilment-report.md ===============
# Shipped-before-paid, week of 7 December

- 3-6 orders a day arrive as OrderShipped first, OrderPaid second.
- Affected orders are ones paid and shipped within a couple of seconds of each
  other (warehouse auto-ship for digital items and gift cards).
- The `orders` topic is partitioned by order id; we consume each partition
  with a single consumer, in offset order.
- We see the two events at consecutive offsets in the same partition, just
  the wrong way round.
- Proposal: hold OrderShipped up to 60 s waiting for OrderPaid, then dead-letter.
