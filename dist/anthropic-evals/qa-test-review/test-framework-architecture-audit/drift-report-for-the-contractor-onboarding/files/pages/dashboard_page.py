from selenium.webdriver.common.by import By

from pages.base_page import BasePage


class DashboardPage(BasePage):
    BALANCE = (By.CSS_SELECTOR, "[data-test=balance]")
    PAYOUTS_LINK = (By.LINK_TEXT, "Payouts")

    def balance(self):
        return self.find(self.BALANCE).text

    def assert_balance(self, expected):
        actual = self.find(self.BALANCE).text
        assert actual == expected, f"balance {actual} != {expected}"

    def open_payouts(self):
        self.find(self.PAYOUTS_LINK).click()
