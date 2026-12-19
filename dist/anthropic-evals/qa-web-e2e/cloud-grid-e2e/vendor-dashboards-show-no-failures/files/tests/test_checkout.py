from selenium.webdriver.common.by import By

BASE = "https://staging.shop.example.test"


def test_cart_shows_added_item(driver):
    driver.get(f"{BASE}/p/BOOK-001")
    driver.find_element(By.CSS_SELECTOR, "[data-test=add-to-cart]").click()
    assert driver.find_element(By.CSS_SELECTOR, "[data-test=cart-count]").text == "1"


def test_guest_checkout_reaches_payment(driver):
    driver.get(f"{BASE}/checkout")
    driver.find_element(By.ID, "guest").click()
    assert "Payment" in driver.title


def test_total_includes_shipping(driver):
    driver.get(f"{BASE}/checkout")
    assert driver.find_element(By.CSS_SELECTOR, "[data-test=total]").text == "$46.95"
