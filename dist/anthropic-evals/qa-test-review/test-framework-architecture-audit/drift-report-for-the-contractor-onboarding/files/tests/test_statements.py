from selenium.webdriver.common.by import By


def test_monthly_statement_downloads(driver):
    driver.find_element(By.ID, "email").send_keys("partner@example.test")
    driver.find_element(By.ID, "password").send_keys("s3cret-pass")
    driver.find_element(By.CSS_SELECTOR, "button[type=submit]").click()
    driver.find_element(By.XPATH, "//nav//a[text()='Statements']").click()
    driver.find_element(By.XPATH, "//table//tr[1]//a[contains(@href,'.pdf')]").click()
    assert "statement" in driver.current_url
