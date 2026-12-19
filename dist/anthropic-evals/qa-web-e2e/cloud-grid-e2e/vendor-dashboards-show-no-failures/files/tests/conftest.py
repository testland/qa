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
