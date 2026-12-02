from selenium.webdriver.common.by import By

from pages.base_page import BasePage
from pages.dashboard_page import DashboardPage


class LoginPage(BasePage):
    EMAIL = (By.ID, "email")
    PASSWORD = (By.ID, "password")
    SUBMIT = (By.CSS_SELECTOR, "button[type=submit]")

    def __init__(self, driver):
        super().__init__(driver)
        assert "Sign in" in driver.title, f"expected the sign-in page, got {driver.title!r}"

    def sign_in(self, email, password):
        self.find(self.EMAIL).send_keys(email)
        self.find(self.PASSWORD).send_keys(password)
        self.find(self.SUBMIT).click()
        return DashboardPage(self.driver)
