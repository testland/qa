import allure
import requests

BASE = "http://localhost:8080"


@allure.feature("orders")
def test_list_orders_returns_page():
    r = requests.get(f"{BASE}/v1/orders?limit=5", timeout=5)
    assert r.status_code == 200
    assert len(r.json()["items"]) <= 5


@allure.feature("orders")
def test_order_totals_include_tax():
    r = requests.get(f"{BASE}/v1/orders/1001", timeout=5)
    assert r.json()["total"] == 1210
