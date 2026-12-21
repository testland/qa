# Isolation suite sign-off for the move to Azure SQL Database

## Problem Description

Stock reservations move from our self-hosted SQL Server 2022 to Azure SQL
Database (General Purpose) on 14 January; the cutover plan is in
`docs/CUTOVER.md`. The plan says the only change is the connection string, and
QA's sign-off item is "isolation suite green". It is green today, against the
SQL Server 2022 container in CI.

I am the one signing that item and I want it to mean something on the database
we will actually be running on. Please make the isolation suite tell the truth
about Azure SQL Database, and make `reserve()` safe there if it is not. CI can
only run the SQL Server container image; we have no Azure database in CI. There
is no database on this machine either.

## Output Specification

- Update `tests/db/test_reserve_isolation.py` and
  `.github/workflows/isolation.yml` as needed.
- Change `inventory/reserve.py` if it is not safe on the target database.
- Write `docs/isolation-signoff.md`: what differs on the target, what the suite
  now proves, and whether the sign-off item can be ticked.

## Input Files

Extract the following files before beginning.

=============== FILE: inventory/reserve.py ===============
class OutOfStock(Exception):
    pass


def reserve(conn, sku, qty, _after_update=lambda: None):
    """pyodbc connection, autocommit off, default isolation (READ COMMITTED)."""
    cur = conn.cursor()
    cur.execute("SELECT on_hand FROM stock WHERE sku = ?", sku)
    on_hand = cur.fetchone()[0]
    if on_hand < qty:
        conn.rollback()
        raise OutOfStock(sku)
    cur.execute("UPDATE stock SET on_hand = on_hand - ? WHERE sku = ?", qty, sku)
    _after_update()  # test hook
    conn.commit()

=============== FILE: tests/db/test_reserve_isolation.py ===============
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

=============== FILE: .github/workflows/isolation.yml ===============
name: isolation
on: [pull_request]
jobs:
  mssql:
    runs-on: ubuntu-latest
    services:
      mssql:
        image: mcr.microsoft.com/mssql/server:2022-latest
        env: { ACCEPT_EULA: "Y", MSSQL_SA_PASSWORD: "${{ secrets.CI_SA_PASSWORD }}" }
        ports: ["1433:1433"]
    env:
      TEST_ODBC: "DRIVER={ODBC Driver 18 for SQL Server};SERVER=localhost;DATABASE=stocktest;UID=sa;PWD=${{ secrets.CI_SA_PASSWORD }};TrustServerCertificate=yes"
    steps:
      - uses: actions/checkout@v4
      - run: sqlcmd -C -S localhost -U sa -P "${{ secrets.CI_SA_PASSWORD }}" -Q "CREATE DATABASE stocktest"
      - run: pip install pytest pyodbc
      - run: pytest tests/db -v

=============== FILE: docs/CUTOVER.md ===============
# Cutover: stock service to Azure SQL Database

- Target: Azure SQL Database, General Purpose, single database `stock`.
- Date: 2027-01-14, 06:00 UTC.
- Schema: unchanged (deployed with the same migrations).
- App change: connection string only.
- Sign-off items: (1) migrations apply cleanly, (2) isolation suite green,
  (3) load test at 2x peak.
