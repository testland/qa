# Nightly E2E ran until the 6-hour cap against a grid with no browsers

## Problem Description

Our nightly E2E job boots a small Selenium Grid with Docker Compose on a
self-hosted runner and runs the pytest suite against it. On 8 December it ran
for six hours until GitHub cancelled it. The notes from the morning after are
in `incidents/2026-12-08-nightly.md`.

What I want: when the grid is not usable, the job should fail within a couple
of minutes with a message that says so, instead of eating the night. The runner
should also be left clean whatever happens, because the leftover stack from
that night was still holding memory the next morning.

Do not change the tests themselves.

## Output Specification

- Update `.github/workflows/nightly-e2e.yml` and, if needed,
  `grid/docker-compose.yml`.
- In your answer, explain what went wrong on 8 December.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/nightly-e2e.yml ===============
name: nightly-e2e
on:
  schedule:
    - cron: "0 1 * * *"
  workflow_dispatch:
jobs:
  e2e:
    runs-on: [self-hosted, linux, e2e]
    steps:
      - uses: actions/checkout@v5
      - name: Start grid
        run: docker compose -f grid/docker-compose.yml up -d
      - name: Wait for grid
        run: |
          until curl -sf http://localhost:4444/status > /dev/null; do
            sleep 2
          done
          echo "Grid is up"
      - name: Run E2E
        run: python -m pytest -n 4 tests/e2e --grid-url http://localhost:4444
      - name: Stop grid
        run: docker compose -f grid/docker-compose.yml down

=============== FILE: grid/docker-compose.yml ===============
services:
  selenium-hub:
    image: selenium/hub:4.27.0-20241225
    ports: ["4442:4442", "4443:4443", "4444:4444"]

  chrome-1:
    image: selenium/node-chrome:4.27.0-20241225
    shm_size: 2gb
    depends_on: [selenium-hub]
    environment:
      - SE_EVENT_BUS_HOST=selenium-hub
      - SE_EVENT_BUS_PUBLISH_PORT=4442
      - SE_EVENT_BUS_SUBSCRIBE_PORT=4443
      - SE_NODE_MAX_SESSIONS=2

  chrome-2:
    image: selenium/node-chrome:4.27.0-20241225
    shm_size: 2gb
    depends_on: [selenium-hub]
    environment:
      - SE_EVENT_BUS_HOST=selenium-hub
      - SE_EVENT_BUS_PUBLISH_PORT=4442
      - SE_EVENT_BUS_SUBSCRIBE_PORT=4443
      - SE_NODE_MAX_SESSIONS=2

=============== FILE: tests/e2e/conftest.py ===============
import pytest
from selenium import webdriver


def pytest_addoption(parser):
    parser.addoption("--grid-url", default="http://localhost:4444")


@pytest.fixture
def driver(request):
    drv = webdriver.Remote(command_executor=request.config.getoption("--grid-url"),
                           options=webdriver.ChromeOptions())
    yield drv
    drv.quit()

=============== FILE: incidents/2026-12-08-nightly.md ===============
# Nightly 2026-12-08

- 01:00:41 Start grid: hub, chrome-1, chrome-2 created.
- 01:00:49 Wait for grid: "Grid is up".
- 01:00:50 Run E2E started, 4 workers, 612 tests.
- Every test errored after five minutes with
  `SessionNotCreatedException: Could not start a new session. New session request timed out`.
- 07:00:41 Job cancelled by GitHub (maximum execution time).
- Morning: `docker ps -a` on the runner showed `selenium-hub` Up 7 hours,
  `chrome-1` and `chrome-2` Exited (1) at 01:00:52 - the node log says the
  browser failed to start after the image cache was pruned overnight.
- The "Stop grid" step never ran; the hub was still up at 09:30.
