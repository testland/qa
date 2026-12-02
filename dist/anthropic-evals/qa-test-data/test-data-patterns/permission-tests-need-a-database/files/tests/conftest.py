import pytest

from app.db import connect


@pytest.fixture
def db():
    # CI points this at the shared Postgres test instance (about 1.5 s per
    # connection plus schema reset); sqlite keeps it runnable on a laptop.
    conn = connect()
    yield conn
    conn.close()
