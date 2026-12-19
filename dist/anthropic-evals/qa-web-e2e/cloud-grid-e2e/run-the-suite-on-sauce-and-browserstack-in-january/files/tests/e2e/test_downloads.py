from selenium.webdriver.common.by import By

from .conftest import SAUCE_HUB

BASE = "https://staging.internal.example.test"


def test_invoice_pdf_link(driver):
    driver.get(f"{BASE}/invoices/INV-1001")
    link = driver.find_element(By.CSS_SELECTOR, "[data-test=pdf]")
    assert link.get_attribute("href").endswith(".pdf")
    assert "saucelabs.com" in SAUCE_HUB  # sanity: we only run on the grid
