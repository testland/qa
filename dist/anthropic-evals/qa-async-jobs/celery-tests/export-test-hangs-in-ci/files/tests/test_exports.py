from proj import repository, storage
from proj.exports import export_orders_csv


def test_export_writes_csv(monkeypatch):
    written = {}
    monkeypatch.setattr(repository, "orders_since", lambda account_id, since: [{"id": 1}, {"id": 2}])
    monkeypatch.setattr(storage, "put_csv", lambda key, rows: written.update({key: rows}))

    result = export_orders_csv.delay(42, "2026-11-01")

    assert result.get(timeout=30) == {
        "status": "ok",
        "rows": 2,
        "key": "exports/42/orders-since-2026-11-01.csv",
    }
    assert written["exports/42/orders-since-2026-11-01.csv"] == [{"id": 1}, {"id": 2}]
