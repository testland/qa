# Renamed users still show their old name days later, until someone flushes Redis

## Problem Description

Support has three tickets this month with the same shape: a user changes their
display name, and their profile card keeps showing the old one for days. Each
time, an engineer ran `FLUSHDB` on the cache and it fixed itself.

Profiles are cached in Redis for five minutes. We do not invalidate on edit on
purpose: product agreed that up to five minutes of staleness on profile cards
is fine, and the edit path is owned by another team. So "days" means something
is wrong with the cache itself.

The unit tests are green. They run against the in-memory stand-in in
`tests/conftest.py`; CI also has a real Redis 7 service (see the workflow), but
nothing uses it yet.

Find out why entries outlive five minutes, fix it, and give me tests that would
have caught it.

## Output Specification

- Fix `app/profile_cache.py`.
- Add or change tests under `tests/` so that the defect is caught. Tests that
  need a real Redis may read `REDIS_URL`, which the CI workflow provides; they
  may be skipped when it is unset. Python 3.12 with `redis` 5.x and `pytest`.
- Keep the existing tests passing.

## Input Files

Extract the following files before beginning.

=============== FILE: app/__init__.py ===============
"""Storefront application package."""

=============== FILE: app/profile_cache.py ===============
import json

PROFILE_TTL = 300  # seconds


def _key(user_id):
    return f"profile:{user_id}"


def _write(r, user_id, profile, ttl=None):
    r.set(_key(user_id), json.dumps(profile), ex=ttl)


def get_profile(r, db, user_id):
    raw = r.get(_key(user_id))
    if raw is not None:
        return json.loads(raw)
    profile = db.load_profile(user_id)
    _write(r, user_id, profile, ttl=PROFILE_TTL)
    return profile


def record_login(r, db, user_id, at):
    """Called on every successful login."""
    db.set_last_login(user_id, at)
    raw = r.get(_key(user_id))
    if raw is not None:
        profile = json.loads(raw)
        profile["last_login"] = at
        _write(r, user_id, profile)  # keep the cached card's "last seen" current

=============== FILE: tests/conftest.py ===============
import pytest


class FakeRedis:
    """Dict-backed stand-in so unit tests run without a server."""

    def __init__(self):
        self.data = {}

    def get(self, key):
        return self.data.get(key)

    def set(self, key, value, ex=None):
        self.data[key] = value
        return True

    def delete(self, *keys):
        return sum(1 for k in keys if self.data.pop(k, None) is not None)


class FakeDB:
    def __init__(self):
        self.profiles = {7: {"id": 7, "name": "Ada", "last_login": None}}
        self.loads = 0

    def load_profile(self, user_id):
        self.loads += 1
        return dict(self.profiles[user_id])

    def set_last_login(self, user_id, at):
        self.profiles[user_id]["last_login"] = at


@pytest.fixture
def r():
    return FakeRedis()


@pytest.fixture
def db():
    return FakeDB()

=============== FILE: tests/test_profile_cache.py ===============
from app.profile_cache import get_profile, record_login


def test_miss_loads_from_db_and_caches(r, db):
    assert get_profile(r, db, 7)["name"] == "Ada"
    assert get_profile(r, db, 7)["name"] == "Ada"
    assert db.loads == 1


def test_login_updates_cached_last_seen(r, db):
    get_profile(r, db, 7)
    record_login(r, db, 7, "2026-12-01T09:00:00Z")
    assert get_profile(r, db, 7)["last_login"] == "2026-12-01T09:00:00Z"
    assert db.loads == 1

=============== FILE: .github/workflows/test.yml ===============
name: test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      redis:
        image: redis:7-alpine
        ports: ["6379:6379"]
        options: --health-cmd "redis-cli ping" --health-interval 5s
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install "redis>=5,<6" pytest
      - run: pytest -q
        env:
          REDIS_URL: redis://localhost:6379/0
