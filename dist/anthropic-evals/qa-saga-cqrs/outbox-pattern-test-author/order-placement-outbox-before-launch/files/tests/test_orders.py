from app.db import get_connection
from app.orders import place_order


def test_placing_an_order_records_the_order_and_its_event():
    order_id = place_order("c-1", [("SKU-1", 2, 1500), ("SKU-2", 1, 900)])
    conn = get_connection()
    assert conn.execute("SELECT total_cents FROM orders WHERE id = ?", (order_id,)).fetchone() == (3900,)
    row = conn.execute("SELECT event_type, status FROM outbox WHERE aggregate_id = ?", (order_id,)).fetchone()
    assert row == ("OrderPlaced", "PENDING")
