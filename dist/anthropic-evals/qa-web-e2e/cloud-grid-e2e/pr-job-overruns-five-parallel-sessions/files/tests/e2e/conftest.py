import os

import pytest
from selenium import webdriver

OPTIONS = {
    "chrome": webdriver.ChromeOptions,
    "edge": webdriver.EdgeOptions,
    "firefox": webdriver.FirefoxOptions,
    "safari": webdriver.SafariOptions,
}


@pytest.fixture
def driver(request):
    options = OPTIONS[os.environ.get("BS_BROWSER", "chrome")]()
    options.browser_version = os.environ.get("BS_VERSION", "latest")
    options.set_capability("bstack:options", {
        "os": os.environ.get("BS_OS", "Windows"),
        "osVersion": os.environ.get("BS_OS_VERSION", "11"),
        "projectName": "storefront",
        "buildName": os.environ.get("BUILD_TAG", "local"),
        "sessionName": request.node.nodeid,
    })
    hub = (f"https://{os.environ['BROWSERSTACK_USERNAME']}:{os.environ['BROWSERSTACK_ACCESS_KEY']}"
           "@hub-cloud.browserstack.com/wd/hub")
    drv = webdriver.Remote(command_executor=hub, options=options)
    yield drv
    drv.quit()
