from selenium.webdriver.common.by import By

BASE = "https://staging.shop.example.test"


def test_search_returns_results(driver):
    driver.get(f"{BASE}/search?q=book")
    assert len(driver.find_elements(By.CSS_SELECTOR, "[data-test=result]")) > 0


def test_empty_search_shows_hint(driver):
    driver.get(f"{BASE}/search?q=")
    assert driver.find_element(By.CSS_SELECTOR, "[data-test=hint]").is_displayed()
