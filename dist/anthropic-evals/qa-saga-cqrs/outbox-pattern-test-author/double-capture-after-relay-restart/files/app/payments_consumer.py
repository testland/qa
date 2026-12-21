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
