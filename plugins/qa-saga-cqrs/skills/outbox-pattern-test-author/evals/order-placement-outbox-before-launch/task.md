# Cover the new OrderPlaced outbox before it goes live

## Problem Description

Order placement used to publish `OrderPlaced` straight to the broker after
saving the order, and every few weeks warehouse would miss an order because
the publish failed after the commit. So we moved to an outbox: `place_order()`
now records the event in the `outbox` table and a relay publishes it.

It goes live in production next Tuesday. The only test so far is the happy
path in `tests/test_orders.py`. Before we ship, write the test suite for the
outbox side of this - whatever you would want covered for a change like this -
and fix anything the tests turn up.

## Output Specification

- Add tests under `tests/`. `pytest` must pass, and the existing test in
  `tests/test_orders.py` must still pass unchanged.
- Fix anything under `app/` your tests show to be wrong; keep the public
  signature `place_order(customer_id, lines)` so callers do not change.
- In your answer, list what the suite covers and anything you found.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: app/__init__.py ===============
"""Order placement with a transactional outbox."""

=============== FILE: app/db.py ===============
import os
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, total_cents INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS order_lines (order_id TEXT NOT NULL, sku TEXT NOT NULL, qty INTEGER NOT NULL, price_cents INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS outbox (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    aggregate_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING'
);
"""


def get_connection():
    return sqlite3.connect(os.environ.get("ORDERS_DB", "orders.db"))


def init_schema():
    with get_connection() as conn:
        conn.executescript(SCHEMA)

=============== FILE: app/outbox.py ===============
import json
import uuid

from app.db import get_connection


class Outbox:
    """Records integration events for the relay to publish."""

    def add(self, event_type, aggregate_id, payload):
        event_id = uuid.uuid4().hex
        with get_connection() as conn:
            conn.execute(
                "INSERT INTO outbox (id, aggregate_id, event_type, payload) VALUES (?, ?, ?, ?)",
                (event_id, aggregate_id, event_type, json.dumps(payload)),
            )
        return event_id

=============== FILE: app/orders.py ===============
import uuid

from app.db import get_connection
from app.outbox import Outbox

outbox = Outbox()


def place_order(customer_id, lines):
    """lines: list of (sku, qty, price_cents). Returns the new order id."""
    order_id = "o-" + uuid.uuid4().hex[:12]
    total = sum(qty * price for _, qty, price in lines)
    with get_connection() as conn:
        conn.execute("INSERT INTO orders VALUES (?, ?, ?)", (order_id, customer_id, total))
        conn.executemany(
            "INSERT INTO order_lines VALUES (?, ?, ?, ?)",
            [(order_id, sku, qty, price) for sku, qty, price in lines],
        )
    outbox.add("OrderPlaced", order_id, {"order_id": order_id, "customer_id": customer_id,
                                         "total_cents": total, "lines": lines})
    return order_id

=============== FILE: app/relay.py ===============
import json


class Relay:
    def __init__(self, conn, broker, batch_size=100):
        self.conn = conn
        self.broker = broker
        self.batch_size = batch_size

    def run_once(self):
        rows = self.conn.execute(
            "SELECT seq, id, event_type, payload FROM outbox WHERE status = 'PENDING' "
            "ORDER BY seq LIMIT ?",
            (self.batch_size,),
        ).fetchall()
        for seq, event_id, event_type, payload in rows:
            self.broker.publish("orders", {"id": event_id, "type": event_type, "payload": json.loads(payload)})
            with self.conn:
                self.conn.execute("UPDATE outbox SET status = 'PUBLISHED' WHERE seq = ?", (seq,))
        return len(rows)

=============== FILE: tests/conftest.py ===============
import pytest

from app import db


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch):
    monkeypatch.setenv("ORDERS_DB", str(tmp_path / "orders.db"))
    db.init_schema()

=============== FILE: tests/test_orders.py ===============
from app.db import get_connection
from app.orders import place_order


def test_placing_an_order_records_the_order_and_its_event():
    order_id = place_order("c-1", [("SKU-1", 2, 1500), ("SKU-2", 1, 900)])
    conn = get_connection()
    assert conn.execute("SELECT total_cents FROM orders WHERE id = ?", (order_id,)).fetchone() == (3900,)
    row = conn.execute("SELECT event_type, status FROM outbox WHERE aggregate_id = ?", (order_id,)).fetchone()
    assert row == ("OrderPlaced", "PENDING")
