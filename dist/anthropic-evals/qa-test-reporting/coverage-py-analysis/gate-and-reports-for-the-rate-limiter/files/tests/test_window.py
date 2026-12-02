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
