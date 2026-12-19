# Cross-browser PR check is red most days with "All parallel tests are currently in use"

## Problem Description

Our cross-browser PR check runs the Selenium/pytest E2E suite on BrowserStack
Automate. Since we added more browsers in November it fails most days, but not
on anything in the app: the failures are session errors like the excerpt in
`ci-logs/pr-run-5120.txt`, and the jobs that do pass take 40+ minutes.

We pay for 5 parallel sessions on our plan and nobody else uses the account.
The suite is 80 tests per browser and a test takes about 35 s on the grid
including session start-up.

The team wants the PR check reliable and back under 25 minutes. Coverage of the
other browsers can move to a nightly run, which can take as long as it needs.

## Output Specification

- Change `.github/workflows/cross-browser.yml` and any other files you need to.
- Add a nightly workflow if you move browsers out of the PR check.
- In your answer, show the arithmetic for the PR check's expected wall-clock
  time.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/cross-browser.yml ===============
name: cross-browser
on:
  pull_request:
jobs:
  grid:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        browser:
          - { name: chrome, version: latest, os: Windows, osVersion: "11" }
          - { name: edge, version: latest, os: Windows, osVersion: "11" }
          - { name: firefox, version: latest, os: Windows, osVersion: "11" }
          - { name: safari, version: "18", os: "OS X", osVersion: Sequoia }
          - { name: chrome, version: latest-1, os: Windows, osVersion: "10" }
          - { name: firefox, version: latest, os: "OS X", osVersion: Sequoia }
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt
      - name: Run E2E on BrowserStack
        env:
          BROWSERSTACK_USERNAME: ${{ secrets.BROWSERSTACK_USERNAME }}
          BROWSERSTACK_ACCESS_KEY: ${{ secrets.BROWSERSTACK_ACCESS_KEY }}
          BS_BROWSER: ${{ matrix.browser.name }}
          BS_VERSION: ${{ matrix.browser.version }}
          BS_OS: ${{ matrix.browser.os }}
          BS_OS_VERSION: ${{ matrix.browser.osVersion }}
          BUILD_TAG: pr-${{ github.event.pull_request.number }}
        run: pytest tests/e2e

=============== FILE: pytest.ini ===============
[pytest]
addopts = -n auto --dist loadfile -p no:cacheprovider
testpaths = tests
markers =
    smoke: fast path checks

=============== FILE: requirements.txt ===============
selenium==4.27.1
pytest==8.3.4
pytest-xdist==3.6.1

=============== FILE: tests/e2e/conftest.py ===============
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

=============== FILE: ci-logs/pr-run-5120.txt ===============
grid (safari, 18, OS X, Sequoia)   Run E2E on BrowserStack
  bringing up nodes...
  4 workers [80 items]
  ...
  ERROR tests/e2e/test_checkout.py::test_guest_checkout - selenium.common.exceptions.WebDriverException:
    Message: All parallel tests are currently in use, including the queued tests. Please wait to finish
    or upgrade your plan to add more sessions.
  ERROR tests/e2e/test_search.py::test_filters - selenium.common.exceptions.WebDriverException:
    Message: All parallel tests are currently in use, including the queued tests. ...
  ...
  ===== 49 passed, 31 errors in 2412.77s (0:40:12) =====
