from selenium.webdriver.common.by import By

from pages.login_page import LoginPage


def test_payout_request_is_listed_as_pending(driver):
    dashboard = LoginPage(driver).sign_in("partner@example.test", "s3cret-pass")
    dashboard.open_payouts()
    driver.find_element(By.ID, "request-payout").click()
    driver.find_element(By.NAME, "amount").send_keys("200")
    driver.find_element(By.CSS_SELECTOR, "form#payout button.primary").click()
    rows = driver.find_elements(By.CSS_SELECTOR, "table.payouts tr.pending")
    assert len(rows) == 1
