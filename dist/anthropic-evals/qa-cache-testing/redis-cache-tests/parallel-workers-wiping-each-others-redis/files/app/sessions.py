import json
import secrets

SESSION_TTL = 1800


def create_session(r, user_id):
    sid = secrets.token_hex(8)
    r.set(f"sess:{sid}", json.dumps({"user": user_id}), ex=SESSION_TTL)
    return sid


def load_session(r, sid):
    raw = r.get(f"sess:{sid}")
    return json.loads(raw) if raw else None
