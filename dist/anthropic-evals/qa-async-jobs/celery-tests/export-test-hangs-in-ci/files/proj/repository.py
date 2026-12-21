import os

import psycopg


def orders_since(account_id, since):
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        cur = conn.execute(
            "select id, total_cents, created_at from orders where account_id = %s and created_at >= %s",
            (account_id, since),
        )
        return [dict(zip(("id", "total_cents", "created_at"), row)) for row in cur.fetchall()]
