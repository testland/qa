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
