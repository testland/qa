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
