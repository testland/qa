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
