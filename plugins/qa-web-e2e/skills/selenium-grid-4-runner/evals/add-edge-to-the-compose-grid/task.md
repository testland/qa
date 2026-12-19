# Add Microsoft Edge to our Docker Compose grid and the nightly matrix

## Problem Description

A customer hit a layout bug that only reproduces in Edge, so Edge needs to join
the nightly run. Our grid is a Docker Compose stack (`grid/docker-compose.yml`)
that CI boots for each nightly, and the browsers the nightly covers are listed
in `.github/workflows/nightly-grid.yml`.

While you are in there, one more thing that has been bugging us (lower
priority): for the last couple of weeks the Chrome node sometimes does not show
up in the Grid UI after the runner has pulled fresh images, and the Chrome jobs
then fail with session-creation errors until someone restarts things. Firefox
has never done this. If you can see why, fix it too.

The person who set up the Chrome node wanted us to always test the current
Chrome; please keep that goal in mind.

## Output Specification

- Update `grid/docker-compose.yml` to add an Edge node.
- Update `.github/workflows/nightly-grid.yml` so Edge runs in the nightly.
- Update `tests/conftest.py` if Edge needs it.
- In your answer, explain what you think is behind the Chrome node problem and
  how the stack should be kept on current browsers from now on.

## Input Files

Extract the following files before beginning.

=============== FILE: grid/docker-compose.yml ===============
services:
  selenium-hub:
    image: selenium/hub:4.21.0-20240517
    ports: ["4442:4442", "4443:4443", "4444:4444"]

  chrome:
    # latest so we always test the current Chrome
    image: selenium/node-chrome:latest
    shm_size: 2gb
    depends_on: [selenium-hub]
    environment:
      - SE_EVENT_BUS_HOST=selenium-hub
      - SE_EVENT_BUS_PUBLISH_PORT=4442
      - SE_EVENT_BUS_SUBSCRIBE_PORT=4443

  firefox:
    image: selenium/node-firefox:4.21.0-20240517
    shm_size: 2gb
    depends_on: [selenium-hub]
    environment:
      - SE_EVENT_BUS_HOST=selenium-hub
      - SE_EVENT_BUS_PUBLISH_PORT=4442
      - SE_EVENT_BUS_SUBSCRIBE_PORT=4443

=============== FILE: .github/workflows/nightly-grid.yml ===============
name: nightly-grid
on:
  schedule:
    - cron: "30 1 * * *"
jobs:
  e2e:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        browser: [chrome, firefox]
    steps:
      - uses: actions/checkout@v5
      - run: docker compose -f grid/docker-compose.yml pull
      - run: docker compose -f grid/docker-compose.yml up -d
      - name: Wait for grid
        run: |
          for i in $(seq 1 60); do
            curl -s http://localhost:4444/status | grep -q '"ready": *true' && exit 0
            sleep 2
          done
          echo "grid not ready"; exit 1
      - run: pip install -r requirements.txt
      - run: python -m pytest tests -n 2 --browser ${{ matrix.browser }}
      - if: always()
        run: docker compose -f grid/docker-compose.yml down

=============== FILE: tests/conftest.py ===============
import pytest
from selenium import webdriver

OPTIONS = {
    "chrome": webdriver.ChromeOptions,
    "firefox": webdriver.FirefoxOptions,
}


def pytest_addoption(parser):
    parser.addoption("--browser", default="chrome", choices=sorted(OPTIONS))


@pytest.fixture
def driver(request):
    options = OPTIONS[request.config.getoption("--browser")]()
    drv = webdriver.Remote(command_executor="http://localhost:4444", options=options)
    yield drv
    drv.quit()

=============== FILE: requirements.txt ===============
selenium==4.21.0
pytest==8.2.1
pytest-xdist==3.6.1
