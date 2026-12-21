def flush_view_counts(r, db):
    """Nightly at 02:00: move view counters into Postgres."""
    for key in r.scan_iter(match="views:*", count=1000):
        product_id = int(key.split(":", 1)[1])
        db.add_views(product_id, int(r.getdel(key) or 0))
