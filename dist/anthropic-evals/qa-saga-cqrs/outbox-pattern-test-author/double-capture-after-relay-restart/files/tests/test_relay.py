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
