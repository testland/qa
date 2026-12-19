from app.catalog_cache import (
    PRODUCT_TTL,
    cache_product,
    get_cached_product,
    record_view,
    recently_viewed,
)


def test_product_round_trip_with_ttl(r):
    cache_product(r, {"id": 1, "name": "Kettle"})
    assert get_cached_product(r, 1)["name"] == "Kettle"
    assert 0 < r.ttl("product:1") <= PRODUCT_TTL


def test_recently_viewed_is_capped(r):
    for pid in range(60):
        record_view(r, 9, pid)
    assert len(recently_viewed(r, 9)) == 50
    assert recently_viewed(r, 9)[0] == 59
