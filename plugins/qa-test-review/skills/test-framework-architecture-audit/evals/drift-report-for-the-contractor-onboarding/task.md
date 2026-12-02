# How far has the partner-portal UI test code drifted, before contractors join

## Problem Description

Four contractors join the partner-portal team next month and will mostly be
writing UI tests. Leadership has asked for a written answer to two questions
before then: how far the UI test code has drifted from our conventions, and
whether the page-object layer is in good enough shape for new people to extend
without making it worse.

The suite is Python, pytest and Selenium. Everything that exists is below. The
original author left last year; nobody currently on the team wrote most of it.

## Output Specification

Write `audit/ui-test-framework.md` answering both questions with evidence
(file and line), and saying what to do before the contractors start. Do not
change any existing file.

## Input Files

Extract the following files before beginning.

=============== FILE: README.md ===============
# partner-portal-ui-tests

Selenium UI tests for the partner portal. Page objects live in `pages/`.

    pip install -r requirements.txt
    pytest

=============== FILE: conftest.py ===============
import pytest
from selenium import webdriver


@pytest.fixture
def driver():
    drv = webdriver.Chrome()
    drv.get("https://portal.staging.example.test/login")
    yield drv
    drv.quit()

=============== FILE: pages/base_page.py ===============
class BasePage:
    def __init__(self, driver):
        self.driver = driver

    def find(self, locator):
        return self.driver.find_element(*locator)

=============== FILE: pages/login_page.py ===============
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

=============== FILE: pages/dashboard_page.py ===============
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

=============== FILE: tests/test_login.py ===============
from pages.login_page import LoginPage


def test_partner_lands_on_dashboard_after_sign_in(driver):
    dashboard = LoginPage(driver).sign_in("partner@example.test", "s3cret-pass")
    assert dashboard.balance().startswith("€")

=============== FILE: tests/test_dashboard.py ===============
from pages.login_page import LoginPage


def test_dashboard_shows_current_balance(driver):
    dashboard = LoginPage(driver).sign_in("partner@example.test", "s3cret-pass")
    dashboard.assert_balance("€1,240.00")

=============== FILE: tests/test_payouts.py ===============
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

=============== FILE: tests/test_statements.py ===============
from selenium.webdriver.common.by import By


def test_monthly_statement_downloads(driver):
    driver.find_element(By.ID, "email").send_keys("partner@example.test")
    driver.find_element(By.ID, "password").send_keys("s3cret-pass")
    driver.find_element(By.CSS_SELECTOR, "button[type=submit]").click()
    driver.find_element(By.XPATH, "//nav//a[text()='Statements']").click()
    driver.find_element(By.XPATH, "//table//tr[1]//a[contains(@href,'.pdf')]").click()
    assert "statement" in driver.current_url
