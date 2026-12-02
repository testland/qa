# Add tests for the seat-invite permission rule

## Problem Description

`can_invite(inviter, org)` in `app/permissions.py` landed last week with no
tests. It is a pure function over a user and an org, like `can_export`.

The trouble is how the existing tests get their users. Every permission test
takes the `db` fixture just to obtain a user dict, and in CI that fixture is a
real Postgres connection with a schema reset, so the export-permission file
alone spends most of its time talking to a database it never reads from. The
seat-management spec has about thirty more rules like `can_invite` coming this
quarter, and we plan to turn on `pytest-xdist` once the suite is fast enough.

I'd like the `can_invite` tests to be cheap to write and cheap to run, and I'd
like whatever you do to the test-data helpers to be what the next thirty rules
are written with.

## Output Specification

- Add `tests/test_invite_permissions.py` covering every rule in `can_invite`
  (inactive inviter, other org, member role, free-plan non-owner, seat limit
  reached, and the allowed cases).
- Rework `tests/helpers.py` (and the existing tests that use it, if needed)
  as you see fit.
- The repository tests in `tests/test_repository.py` read rows back from the
  database and must keep doing so.
- Do not change anything under `app/`.
- `pytest` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: pyproject.toml ===============
[project]
name = "workspace-permissions"
version = "0.4.0"
requires-python = ">=3.11"

[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]

=============== FILE: app/db.py ===============
import sqlite3

SCHEMA = """
CREATE TABLE orgs (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    plan TEXT NOT NULL,
    seat_limit INTEGER NOT NULL,
    seats_used INTEGER NOT NULL
);
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    org_id INTEGER NOT NULL REFERENCES orgs(id),
    mfa_enabled INTEGER NOT NULL,
    created_at TEXT NOT NULL
);
"""


def connect(url=":memory:"):
    conn = sqlite3.connect(url)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn

=============== FILE: app/repository.py ===============
def find_active_users(conn, org_id):
    rows = conn.execute(
        "SELECT * FROM users WHERE org_id = ? AND status = 'active' ORDER BY id",
        (org_id,),
    ).fetchall()
    return [dict(r) for r in rows]

=============== FILE: app/permissions.py ===============
INVITER_ROLES = {"admin", "owner"}


def can_export(user):
    return user["status"] == "active" and bool(user["mfa_enabled"])


def can_invite(inviter, org):
    """Rules from the seat-management spec (v3)."""
    if inviter["status"] != "active":
        return False
    if inviter["org_id"] != org["id"]:
        return False
    if inviter["role"] not in INVITER_ROLES:
        return False
    if org["plan"] == "free" and inviter["role"] != "owner":
        return False
    return org["seats_used"] < org["seat_limit"]

=============== FILE: tests/conftest.py ===============
import pytest

from app.db import connect


@pytest.fixture
def db():
    # CI points this at the shared Postgres test instance (about 1.5 s per
    # connection plus schema reset); sqlite keeps it runnable on a laptop.
    conn = connect()
    yield conn
    conn.close()

=============== FILE: tests/helpers.py ===============
def create_org(db, **overrides):
    org = {"id": 1, "name": "Test Org", "plan": "team", "seat_limit": 10, "seats_used": 3}
    org.update(overrides)
    db.execute(
        "INSERT INTO orgs (id, name, plan, seat_limit, seats_used) "
        "VALUES (:id, :name, :plan, :seat_limit, :seats_used)",
        org,
    )
    return org


def create_user(db, **overrides):
    user = {
        "email": "pat@example.test",
        "full_name": "Pat Example",
        "role": "member",
        "status": "active",
        "org_id": 1,
        "mfa_enabled": 1,
        "created_at": "2026-01-15T09:00:00Z",
    }
    user.update(overrides)
    cur = db.execute(
        "INSERT INTO users (email, full_name, role, status, org_id, mfa_enabled, created_at) "
        "VALUES (:email, :full_name, :role, :status, :org_id, :mfa_enabled, :created_at)",
        user,
    )
    user["id"] = cur.lastrowid
    return user

=============== FILE: tests/test_export_permissions.py ===============
from app.permissions import can_export
from tests.helpers import create_org, create_user


def test_active_user_with_mfa_can_export(db):
    create_org(db)
    user = create_user(db)
    assert can_export(user)


def test_suspended_user_cannot_export(db):
    create_org(db)
    user = create_user(db, status="suspended")
    assert not can_export(user)


def test_user_without_mfa_cannot_export(db):
    create_org(db)
    user = create_user(db, mfa_enabled=0)
    assert not can_export(user)

=============== FILE: tests/test_repository.py ===============
from app.repository import find_active_users
from tests.helpers import create_org, create_user


def test_find_active_users_skips_suspended(db):
    create_org(db)
    create_user(db, email="ana@example.test")
    create_user(db, email="ben@example.test", status="suspended")
    assert [u["email"] for u in find_active_users(db, 1)] == ["ana@example.test"]


def test_find_active_users_is_scoped_to_the_org(db):
    create_org(db)
    create_org(db, id=2, name="Other Org")
    create_user(db, email="ana@example.test")
    create_user(db, email="cy@example.test", org_id=2)
    assert [u["email"] for u in find_active_users(db, 2)] == ["cy@example.test"]

