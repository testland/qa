import allure
import requests

BASE = "http://localhost:8080"


@allure.feature("health")
def test_health_endpoint_reports_ok():
    r = requests.get(f"{BASE}/health", timeout=5)
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
