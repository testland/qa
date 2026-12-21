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
