import threading
import time

import psycopg
from psycopg import IsolationLevel

from tests.db.conftest import DAY, DSN

COUNT = "SELECT count(*) FROM orders WHERE created_on = %s"
REVENUE = "SELECT coalesce(sum(amount_cents), 0) FROM orders WHERE created_on = %s"


def insert_order_soon():
    time.sleep(0.2)
    with psycopg.connect(DSN, autocommit=True) as w:
        w.execute("INSERT INTO orders (created_on, amount_cents) VALUES (%s, 1500)", (DAY,))


def test_report_is_torn_under_read_committed():
    with psycopg.connect(DSN) as r:
        r.isolation_level = IsolationLevel.READ_COMMITTED
        count = r.execute(COUNT, (DAY,)).fetchone()[0]
        writer = threading.Thread(target=insert_order_soon)
        writer.start()
        time.sleep(0.5)
        revenue = r.execute(REVENUE, (DAY,)).fetchone()[0]
        r.commit()
        writer.join()
    assert (count, revenue) == (3, 4500)
