# Redis-backed tests went flaky the week we turned on four pytest-xdist workers

## Problem Description

Last week we added `-n 4` to `pytest.ini` to get the suite under five minutes.
Since then the Redis-backed tests fail on roughly a third of CI runs, never the
same test twice: rate-limit counts come back too high, a session that was just
created is gone, the "one key per client" check sees keys it never wrote.
Re-running usually goes green. With `-n 0` everything passes every time.

I do not want to give up the parallelism, and I do not want a retry plugin
papering over it. Make the Redis tests reliable under xdist, and make the
fixtures safe for someone to run on a laptop against the Redis described in
`docs/local-dev.md`.

## Output Specification

Change `tests/conftest.py`, `tests/helpers.py` and the test files as needed
(Python 3.12, `redis` 5.x, `pytest`, `pytest-xdist`). Do not change `app/`.
Keep every existing test's intent. CI runs a single Redis 7 container with
default settings at `REDIS_URL`.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
addopts = -n 4 -q
testpaths = tests

=============== FILE: app/__init__.py ===============
"""Storefront application package."""

=============== FILE: app/rate_limit.py ===============
def hit(r, client_id, limit=5, window=60):
    """Fixed-window limiter. Returns True if the request is allowed."""
    key = f"rl:{client_id}"
    count = r.incr(key)
    if count == 1:
        r.expire(key, window)
    return count <= limit

=============== FILE: app/sessions.py ===============
import json
import secrets

SESSION_TTL = 1800


def create_session(r, user_id):
    sid = secrets.token_hex(8)
    r.set(f"sess:{sid}", json.dumps({"user": user_id}), ex=SESSION_TTL)
    return sid


def load_session(r, sid):
    raw = r.get(f"sess:{sid}")
    return json.loads(raw) if raw else None

=============== FILE: tests/conftest.py ===============
import os

import pytest
import redis


@pytest.fixture(scope="session")
def r():
    url = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
    client = redis.Redis.from_url(url, decode_responses=True)
    yield client
    client.close()


@pytest.fixture(autouse=True)
def clean_redis(r):
    yield
    r.flushall()

=============== FILE: tests/helpers.py ===============
def keys_with_prefix(r, prefix):
    return r.keys(f"{prefix}*")

=============== FILE: tests/test_rate_limit.py ===============
from app.rate_limit import hit
from tests.helpers import keys_with_prefix


def test_allows_up_to_limit_then_blocks(r):
    results = [hit(r, "client-a") for _ in range(6)]
    assert results == [True] * 5 + [False]


def test_one_key_per_client(r):
    hit(r, "client-a")
    hit(r, "client-b")
    assert sorted(keys_with_prefix(r, "rl:")) == ["rl:client-a", "rl:client-b"]


def test_window_has_a_ttl(r):
    hit(r, "client-c")
    assert 0 < r.ttl("rl:client-c") <= 60

=============== FILE: tests/test_sessions.py ===============
from app.sessions import SESSION_TTL, create_session, load_session
from tests.helpers import keys_with_prefix


def test_session_round_trip(r):
    sid = create_session(r, 42)
    assert load_session(r, sid) == {"user": 42}


def test_session_expires(r):
    sid = create_session(r, 42)
    assert 0 < r.ttl(f"sess:{sid}") <= SESSION_TTL


def test_only_one_session_written(r):
    create_session(r, 7)
    assert len(keys_with_prefix(r, "sess:")) == 1

=============== FILE: tests/__init__.py ===============
"""Test package (lets tests import tests.helpers)."""

=============== FILE: docs/local-dev.md ===============
# Local development

`docker compose up` starts the app, Postgres and one Redis on
`localhost:6379`. The app uses database 0 for sessions, rate limits and the
feature-flag cache; the background worker uses database 1 for its job queue.
`REDIS_URL` is not set in the default `.env`.
