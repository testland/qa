import os

import pytest
from selenium import webdriver

SAUCE_HUB = "https://ondemand.eu-central-1.saucelabs.com:443/wd/hub"

BROWSERS = {
    "chrome-win": (webdriver.ChromeOptions, "latest", "Windows 11"),
    "edge-win": (webdriver.EdgeOptions, "latest", "Windows 11"),
    "safari-mac": (webdriver.SafariOptions, "18", "macOS 15"),
}


@pytest.fixture
def driver(request):
    factory, version, platform = BROWSERS[os.environ.get("E2E_BROWSER", "chrome-win")]
    opts = factory()
    opts.browser_version = version
    opts.platform_name = platform
    opts.set_capability("sauce:options", {
        "username": os.environ["SAUCE_USERNAME"],
        "accessKey": os.environ["SAUCE_ACCESS_KEY"],
        "build": os.environ.get("BUILD_TAG", "local"),
        "name": request.node.nodeid,
        "tunnelName": os.environ.get("SAUCE_TUNNEL", "staging-tunnel"),
        "screenResolution": "1920x1080",
    })
    drv = webdriver.Remote(command_executor=SAUCE_HUB, options=opts)
    yield drv
    failed = request.node.rep_call.failed if hasattr(request.node, "rep_call") else True
    drv.execute_script("sauce:job-result=" + ("failed" if failed else "passed"))
    drv.quit()


@pytest.hookimpl(wrapper=True)
def pytest_runtest_makereport(item, call):
    rep = yield
    setattr(item, "rep_" + rep.when, rep)
    return rep
