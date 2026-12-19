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
