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
