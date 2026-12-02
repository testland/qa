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
