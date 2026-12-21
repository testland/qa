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
