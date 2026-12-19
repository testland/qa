# Product pages returned 500 for 45 minutes on Black Friday with Redis OOM errors, and eviction was configured

## Problem Description

On 27 November from 11:40 to 12:25 product pages returned 500. The traceback
was `redis.exceptions.ResponseError: OOM command not allowed when used memory >
'maxmemory'.` from `cache_product`. The write-up is in `ops/incident.md`.

What bothers me is that we did configure eviction for this instance - see
`deploy/redis-cache.conf` - so a full cache should have evicted something
rather than refused writes. The proposals on the table are "double maxmemory"
and "catch the error in cache_product". I would rather understand it first.

I want tests that reproduce this class of failure before the next peak, so we
can see them fail now and pass after whatever we change, and then the fix.

## Output Specification

- Add tests under `tests/` that reproduce the failure against the current code
  and pass after your fix. Tests can use the real Redis 7 service CI provides at
  `REDIS_URL` (see the existing conftest). Python 3.12, `redis` 5.x, `pytest`.
- Fix `app/` (and `deploy/redis-cache.conf` if you decide it is wrong).
- Write `docs/oom-followup.md`: the mechanism, and why the two proposals above
  are or are not the fix.

## Input Files

Extract the following files before beginning.

=============== FILE: deploy/redis-cache.conf ===============
# Cache instance for the storefront (managed Redis 7, applied at provision)
maxmemory 1gb
maxmemory-policy volatile-lru
maxmemory-samples 5

=============== FILE: app/__init__.py ===============
"""Storefront application package."""

=============== FILE: app/catalog_cache.py ===============
import json

PRODUCT_TTL = 3600
RECENT_MAX = 50


def cache_product(r, product):
    r.set(f"product:{product['id']}", json.dumps(product), ex=PRODUCT_TTL)


def get_cached_product(r, product_id):
    raw = r.get(f"product:{product_id}")
    return json.loads(raw) if raw else None


def record_view(r, user_id, product_id):
    """Called on every product page view."""
    r.incr(f"views:{product_id}")
    key = f"recent:{user_id}"
    r.lpush(key, product_id)
    r.ltrim(key, 0, RECENT_MAX - 1)


def recently_viewed(r, user_id):
    return [int(x) for x in r.lrange(f"recent:{user_id}", 0, -1)]

=============== FILE: app/jobs.py ===============
def flush_view_counts(r, db):
    """Nightly at 02:00: move view counters into Postgres."""
    for key in r.scan_iter(match="views:*", count=1000):
        product_id = int(key.split(":", 1)[1])
        db.add_views(product_id, int(r.getdel(key) or 0))

=============== FILE: tests/conftest.py ===============
import os

import pytest
import redis


@pytest.fixture
def r():
    client = redis.Redis.from_url(os.environ["REDIS_URL"], decode_responses=True)
    client.flushdb()
    yield client
    client.flushdb()
    client.close()

=============== FILE: tests/test_catalog_cache.py ===============
from app.catalog_cache import (
    PRODUCT_TTL,
    cache_product,
    get_cached_product,
    record_view,
    recently_viewed,
)


def test_product_round_trip_with_ttl(r):
    cache_product(r, {"id": 1, "name": "Kettle"})
    assert get_cached_product(r, 1)["name"] == "Kettle"
    assert 0 < r.ttl("product:1") <= PRODUCT_TTL


def test_recently_viewed_is_capped(r):
    for pid in range(60):
        record_view(r, 9, pid)
    assert len(recently_viewed(r, 9)) == 50
    assert recently_viewed(r, 9)[0] == 59

=============== FILE: ops/incident.md ===============
# 2026-11-27 storefront 500s (11:40-12:25 UTC)

- 11:02 traffic 6x normal; 1.9M distinct sessions by noon.
- 11:10 onward: `evicted_keys` climbs steadily; product cache hit rate falls
  from 97% to 31%.
- 11:40 first `OOM command not allowed` from `cache_product`; product pages
  500 because the cache write raises.
- `INFO keyspace` at 11:45: `db0:keys=2318402,expires=1204,avg_ttl=2210331`.
- 12:25 on-call ran `FLUSHDB`; errors stopped. Hit rate recovered by 12:50.
