# Run the E2E suite on both Sauce Labs and BrowserStack during the January overlap

## Problem Description

Procurement has moved us from Sauce Labs to BrowserStack Automate from
1 February. Both contracts overlap in January and we want to run the same
suite on both vendors every night of that month so we can compare flake rates
before Sauce goes away.

Right now everything assumes Sauce: the hub URL, the capabilities and the job
status call are in `tests/e2e/conftest.py`, and one test module imports the hub
constant for a helper. Staging is on our internal network, so the Sauce job
opens a Sauce Connect tunnel first; BrowserStack sessions will need the same
kind of access. BrowserStack credentials are already stored as the repo
secrets `BROWSERSTACK_USERNAME` and `BROWSERSTACK_ACCESS_KEY`.

## Output Specification

- Make the suite runnable on either vendor, chosen per CI job, with the same
  browser list on both.
- Update `tests/e2e/conftest.py` (add modules next to it if you like),
  `tests/e2e/test_downloads.py`, and `.github/workflows/nightly-e2e.yml` so
  the nightly runs every browser on both vendors.
- The Sauce side must keep working exactly as today.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/e2e/conftest.py ===============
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

=============== FILE: tests/e2e/test_downloads.py ===============
from selenium.webdriver.common.by import By

from .conftest import SAUCE_HUB

BASE = "https://staging.internal.example.test"


def test_invoice_pdf_link(driver):
    driver.get(f"{BASE}/invoices/INV-1001")
    link = driver.find_element(By.CSS_SELECTOR, "[data-test=pdf]")
    assert link.get_attribute("href").endswith(".pdf")
    assert "saucelabs.com" in SAUCE_HUB  # sanity: we only run on the grid

=============== FILE: .github/workflows/nightly-e2e.yml ===============
name: nightly-e2e
on:
  schedule:
    - cron: "0 2 * * *"
jobs:
  e2e:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        browser: [chrome-win, edge-win, safari-mac]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt
      - name: Start Sauce Connect
        uses: saucelabs/sauce-connect-action@v3
        with:
          username: ${{ secrets.SAUCE_USERNAME }}
          accessKey: ${{ secrets.SAUCE_ACCESS_KEY }}
          tunnelName: staging-tunnel-${{ github.run_id }}-${{ matrix.browser }}
          region: eu-central
      - run: pytest tests/e2e
        env:
          SAUCE_USERNAME: ${{ secrets.SAUCE_USERNAME }}
          SAUCE_ACCESS_KEY: ${{ secrets.SAUCE_ACCESS_KEY }}
          SAUCE_TUNNEL: staging-tunnel-${{ github.run_id }}-${{ matrix.browser }}
          E2E_BROWSER: ${{ matrix.browser }}
          BUILD_TAG: nightly-${{ github.run_number }}

=============== FILE: requirements.txt ===============
selenium==4.27.1
pytest==8.3.4
