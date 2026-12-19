# Vendor dashboards report zero failed sessions while CI had 23 failures

## Problem Description

We run the same pytest/Selenium suite on two grids: desktop browsers on Sauce
Labs and real phones on BrowserStack Automate (`GRID_VENDOR` picks one per CI
job). Our QA lead builds the weekly quality report from the two vendors'
dashboards, and both have shown zero failed sessions for months. Last week CI
had 23 failing tests. On Sauce every job just says "Complete"; on BrowserStack
the sessions have no pass/fail at all.

Note that we deliberately keep one browser session per test module: session
start-up on the real phones is 20-30 s and a module has 3-8 tests. That stays.

Make both dashboards tell the truth about what happened in each session.

## Output Specification

- Change `tests/conftest.py` (add files next to it if you need them). Leave the
  test modules as they are.
- In your answer, show the exact call made to each vendor.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/conftest.py ===============
import os

import pytest
from selenium import webdriver

HUBS = {
    "sauce": "https://ondemand.eu-central-1.saucelabs.com:443/wd/hub",
    "browserstack": "https://hub-cloud.browserstack.com/wd/hub",
}


def _options(vendor, module_name):
    build = os.environ.get("BUILD_TAG", "local")
    if vendor == "sauce":
        opts = webdriver.ChromeOptions()
        opts.browser_version = "latest"
        opts.platform_name = "Windows 11"
        opts.set_capability("sauce:options", {
            "username": os.environ["SAUCE_USERNAME"],
            "accessKey": os.environ["SAUCE_ACCESS_KEY"],
            "build": build,
            "name": module_name,
        })
    else:
        opts = webdriver.ChromeOptions()
        opts.set_capability("bstack:options", {
            "userName": os.environ["BROWSERSTACK_USERNAME"],
            "accessKey": os.environ["BROWSERSTACK_ACCESS_KEY"],
            "deviceName": os.environ.get("BS_DEVICE", "Samsung Galaxy S24"),
            "osVersion": os.environ.get("BS_OS_VERSION", "14.0"),
            "realMobile": "true",
            "buildName": build,
            "sessionName": module_name,
        })
    return opts


@pytest.fixture(scope="module")
def driver(request):
    vendor = os.environ.get("GRID_VENDOR", "sauce")
    drv = webdriver.Remote(command_executor=HUBS[vendor],
                           options=_options(vendor, request.module.__name__))
    yield drv
    drv.quit()

=============== FILE: tests/test_checkout.py ===============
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

=============== FILE: tests/test_search.py ===============
from selenium.webdriver.common.by import By

BASE = "https://staging.shop.example.test"


def test_search_returns_results(driver):
    driver.get(f"{BASE}/search?q=book")
    assert len(driver.find_elements(By.CSS_SELECTOR, "[data-test=result]")) > 0


def test_empty_search_shows_hint(driver):
    driver.get(f"{BASE}/search?q=")
    assert driver.find_element(By.CSS_SELECTOR, "[data-test=hint]").is_displayed()

=============== FILE: pytest.ini ===============
[pytest]
testpaths = tests
