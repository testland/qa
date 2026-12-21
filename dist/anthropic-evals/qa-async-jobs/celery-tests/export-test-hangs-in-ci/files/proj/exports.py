from proj import repository, storage
from proj.celery_app import app


@app.task(bind=True, max_retries=3, acks_late=True)
def export_orders_csv(self, account_id, since):
    rows = repository.orders_since(account_id, since)
    if not rows:
        return {"status": "empty", "rows": 0, "key": None}
    key = f"exports/{account_id}/orders-since-{since}.csv"
    storage.put_csv(key, rows)
    return {"status": "ok", "rows": len(rows), "key": key}
