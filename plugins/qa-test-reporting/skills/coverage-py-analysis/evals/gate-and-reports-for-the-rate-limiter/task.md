# Fail CI under 85% coverage and publish Cobertura and LCOV reports for ratelimit

## Problem Description

`ratelimit` is the small token-bucket and sliding-window library the API gateway
uses to throttle clients. CI already runs the suite under coverage.py and prints
the table at the end of the log, but nothing fails on it and nothing is
published anywhere.

The platform team wants every library on the new CI template by the end of the
month. For us that means two things:

- the build goes red when coverage is under 85%;
- CI leaves a Cobertura XML at `reports/coverage.xml` (the Jenkins Coverage
  plugin picks it up from there) and an LCOV file at `reports/coverage.lcov`
  (the Codecov uploader step reads that path).

The last run on my machine is in `reports/local-run.txt`: 94% total, so 85 should
not be a problem. coverage.py is not installed in this sandbox, so you will not
be able to run it here; `python -m pytest` works.

## Output Specification

- Update `.coveragerc` and `ci/test.sh` so CI enforces the 85% minimum and writes
  both report files at the paths above.
- Do not change anything under `src/`. Keep the existing tests passing; you may
  add tests if you think it helps.
- In your answer, say what exactly the 85% is measured over once your change is in,
  and whether you expect main to pass it.

## Input Files

Extract the following files before beginning.

=============== FILE: pyproject.toml ===============
[project]
name = "ratelimit"
version = "2.4.1"
requires-python = ">=3.10"

[project.optional-dependencies]
dev = ["pytest>=8", "coverage>=7.6"]

[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]

=============== FILE: .coveragerc ===============
[run]
source = src

[report]
show_missing = True

=============== FILE: ci/test.sh ===============
#!/usr/bin/env bash
set -euo pipefail

python -m pip install -e '.[dev]'
coverage run -m pytest -q
coverage report

=============== FILE: src/ratelimit/__init__.py ===============
from .bucket import TokenBucket
from .window import SlidingWindow

__all__ = ["TokenBucket", "SlidingWindow"]

=============== FILE: src/ratelimit/bucket.py ===============
import time


class TokenBucket:
    """Per-client token bucket used by the gateway."""

    def __init__(self, capacity, refill_per_second, now=None):
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self.refill_per_second = refill_per_second
        self.tokens = float(capacity)
        self.updated_at = time.monotonic() if now is None else now

    def _refill(self, now):
        elapsed = now - self.updated_at
        if elapsed > 0:
            self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_per_second)
            self.updated_at = now

    def try_take(self, cost=1, now=None):
        now = time.monotonic() if now is None else now
        self._refill(now)
        if cost <= self.tokens:
            self.tokens -= cost
            return True
        return False

    def retry_after(self, cost=1, now=None):
        """Seconds until `cost` tokens are available (sent as Retry-After)."""
        now = time.monotonic() if now is None else now
        self._refill(now)
        missing = cost - self.tokens
        if missing <= 0:
            return 0.0
        if self.refill_per_second == 0:
            return float("inf")
        return missing / self.refill_per_second

=============== FILE: src/ratelimit/window.py ===============
from collections import deque
from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from collections.abc import Iterable


class SlidingWindow:
    """Counts events in the last `span` seconds."""

    def __init__(self, limit, span):
        self.limit = limit
        self.span = span
        self._events = deque()

    def _evict(self, now):
        while self._events and self._events[0] <= now - self.span:
            self._events.popleft()

    def allow(self, now):
        self._evict(now)
        if len(self._events) < self.limit:
            self._events.append(now)
            return True
        return False

    def load(self, timestamps: "Iterable[float]"):
        for ts in sorted(timestamps):
            self._events.append(ts)

    def reset(self):
        self._events.clear()

=============== FILE: tests/test_bucket.py ===============
import pytest

from ratelimit import TokenBucket


def test_rejects_non_positive_capacity():
    with pytest.raises(ValueError):
        TokenBucket(capacity=0, refill_per_second=1)


def test_takes_until_empty():
    bucket = TokenBucket(capacity=3, refill_per_second=0.5, now=0.0)
    taken = [bucket.try_take(cost=1, now=t) for t in (0.1, 0.2, 0.3, 0.4)]
    assert taken == [True, True, True, False]


def test_refills_over_time():
    bucket = TokenBucket(capacity=2, refill_per_second=1, now=0.0)
    assert bucket.try_take(cost=2, now=0.5)
    assert not bucket.try_take(now=0.6)
    assert bucket.try_take(now=2.0)


def test_retry_after_when_empty():
    bucket = TokenBucket(capacity=2, refill_per_second=2, now=0.0)
    bucket.try_take(cost=2, now=0.0)
    assert bucket.retry_after(cost=1, now=0.25) == pytest.approx(0.25)

=============== FILE: tests/test_window.py ===============
from ratelimit import SlidingWindow


def test_allows_up_to_limit():
    window = SlidingWindow(limit=2, span=10)
    assert window.allow(1) and window.allow(2)
    assert not window.allow(3)


def test_old_events_expire():
    window = SlidingWindow(limit=1, span=10)
    assert window.allow(0)
    assert window.allow(10)


def test_load_seeds_history():
    window = SlidingWindow(limit=2, span=10)
    window.load([5, 4])
    assert not window.allow(6)

=============== FILE: reports/local-run.txt ===============
Name                        Stmts   Miss  Cover   Missing
---------------------------------------------------------
src/ratelimit/__init__.py       3      0   100%
src/ratelimit/bucket.py        30      2    93%   35, 37
src/ratelimit/window.py        21      1    95%   32
---------------------------------------------------------
TOTAL                          54      3    94%
