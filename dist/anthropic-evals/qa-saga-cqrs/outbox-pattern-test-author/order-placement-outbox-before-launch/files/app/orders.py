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
