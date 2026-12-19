import os
import threading

import pyodbc
import pytest

from inventory.reserve import OutOfStock, reserve

CONN = os.environ["TEST_ODBC"]
WAIT = 5


def connect():
    return pyodbc.connect(CONN, autocommit=False)


def on_hand(sku):
    with pyodbc.connect(CONN, autocommit=True) as c:
        return c.execute("SELECT on_hand FROM stock WHERE sku = ?", sku).fetchone()[0]


@pytest.fixture(autouse=True)
def one_unit_in_stock():
    with pyodbc.connect(CONN, autocommit=True) as c:
        c.execute("DROP TABLE IF EXISTS stock")
        c.execute("CREATE TABLE stock (sku varchar(20) PRIMARY KEY, on_hand int NOT NULL)")
        c.execute("INSERT INTO stock VALUES ('SKU-1', 1)")


def test_second_check_waits_for_the_pending_reservation():
    a, b = connect(), connect()
    a_updated, release_a, b_done = threading.Event(), threading.Event(), threading.Event()
    result = {}

    def first():
        reserve(a, "SKU-1", 1, _after_update=lambda: (a_updated.set(), release_a.wait(WAIT)))

    def second():
        assert a_updated.wait(WAIT)
        try:
            reserve(b, "SKU-1", 1)
            result["b"] = "reserved"
        except OutOfStock:
            result["b"] = "out of stock"
        b_done.set()

    threads = [threading.Thread(target=first), threading.Thread(target=second)]
    for t in threads:
        t.start()
    assert a_updated.wait(WAIT)
    assert not b_done.wait(1.0), "b's stock check should wait for a's commit"
    release_a.set()
    for t in threads:
        t.join(timeout=3 * WAIT)
    assert not any(t.is_alive() for t in threads)
    assert result["b"] == "out of stock"
    assert on_hand("SKU-1") == 0
