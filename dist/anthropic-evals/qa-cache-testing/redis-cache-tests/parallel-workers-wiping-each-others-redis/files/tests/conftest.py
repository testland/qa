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
