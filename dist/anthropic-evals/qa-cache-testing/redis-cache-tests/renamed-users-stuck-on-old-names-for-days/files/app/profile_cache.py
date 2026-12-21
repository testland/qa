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
