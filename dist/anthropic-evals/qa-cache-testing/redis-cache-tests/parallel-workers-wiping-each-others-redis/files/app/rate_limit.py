def hit(r, client_id, limit=5, window=60):
    """Fixed-window limiter. Returns True if the request is allowed."""
    key = f"rl:{client_id}"
    count = r.incr(key)
    if count == 1:
        r.expire(key, window)
    return count <= limit
