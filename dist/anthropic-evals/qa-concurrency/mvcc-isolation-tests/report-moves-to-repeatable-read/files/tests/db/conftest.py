import os

import psycopg
import pytest

DSN = os.environ.get("TEST_DSN", "dbname=test")
DAY = "2026-12-18"


@pytest.fixture(autouse=True)
def orders_table():
    with psycopg.connect(DSN, autocommit=True) as c:
        c.execute("DROP TABLE IF EXISTS orders")
        c.execute("CREATE TABLE orders (id serial PRIMARY KEY, "
                  "created_on date NOT NULL, amount_cents int NOT NULL)")
        c.execute("INSERT INTO orders (created_on, amount_cents) VALUES "
                  "(%s, 1000), (%s, 1000), (%s, 1000)", (DAY, DAY, DAY))
    yield
