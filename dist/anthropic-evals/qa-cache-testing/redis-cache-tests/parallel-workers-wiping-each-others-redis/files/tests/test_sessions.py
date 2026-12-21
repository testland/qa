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
