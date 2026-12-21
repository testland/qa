import json

PRODUCT_TTL = 3600
RECENT_MAX = 50


def cache_product(r, product):
    r.set(f"product:{product['id']}", json.dumps(product), ex=PRODUCT_TTL)


def get_cached_product(r, product_id):
    raw = r.get(f"product:{product_id}")
    return json.loads(raw) if raw else None


def record_view(r, user_id, product_id):
    """Called on every product page view."""
    r.incr(f"views:{product_id}")
    key = f"recent:{user_id}"
    r.lpush(key, product_id)
    r.ltrim(key, 0, RECENT_MAX - 1)


def recently_viewed(r, user_id):
    return [int(x) for x in r.lrange(f"recent:{user_id}", 0, -1)]
