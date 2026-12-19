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
