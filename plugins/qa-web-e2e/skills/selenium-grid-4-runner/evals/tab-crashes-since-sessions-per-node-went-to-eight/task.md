# Chrome "tab crashed" failures since we raised sessions per node to 8

## Problem Description

Our self-hosted Selenium Grid runs in Docker Compose on one VM (see
`grid/HOST.md`). To speed up the nightly run we raised the node session limits
on 20 November. Since then 6-9% of nightly tests fail with Chrome crash and
renderer timeout errors (excerpt in `logs/nightly-2026-12-10.txt`), always
different tests, and they pass on re-run.

A teammate's proposal is to go further: raise Chrome to 12 sessions so every
pytest-xdist worker gets a slot immediately. Ops can give us a second VM of the
same size if that helps.

Fix the grid so the nightly is stable again without making it much slower.

## Output Specification

- Update `grid/docker-compose.yml` and, if needed, `pytest.ini`. If you use the
  second VM, add whatever file it needs to join the grid (for example
  `grid/docker-compose.node-host.yml`).
- In your answer, say whether we should take the teammate's proposal and why,
  and how many browser sessions can run at once after your change.

## Input Files

Extract the following files before beginning.

=============== FILE: grid/docker-compose.yml ===============
services:
  selenium-hub:
    image: selenium/hub:4.27.0-20241225
    ports: ["4442:4442", "4443:4443", "4444:4444"]

  chrome:
    image: selenium/node-chrome:4.27.0-20241225
    depends_on: [selenium-hub]
    environment:
      - SE_EVENT_BUS_HOST=selenium-hub
      - SE_EVENT_BUS_PUBLISH_PORT=4442
      - SE_EVENT_BUS_SUBSCRIBE_PORT=4443
      # raised from 1 on 2026-11-20 to speed up the nightly
      - SE_NODE_MAX_SESSIONS=8
      - SE_NODE_OVERRIDE_MAX_SESSIONS=true

  firefox:
    image: selenium/node-firefox:4.27.0-20241225
    depends_on: [selenium-hub]
    environment:
      - SE_EVENT_BUS_HOST=selenium-hub
      - SE_EVENT_BUS_PUBLISH_PORT=4442
      - SE_EVENT_BUS_SUBSCRIBE_PORT=4443
      - SE_NODE_MAX_SESSIONS=4
      - SE_NODE_OVERRIDE_MAX_SESSIONS=true

=============== FILE: grid/HOST.md ===============
# Grid host

- VM: 4 vCPU, 8 GB RAM, Ubuntu 24.04, Docker Engine 27
- Runs the hub and both browser nodes from grid/docker-compose.yml
- Reachable from CI runners as grid-host-1.ci.internal (ports 4442-4444 open)
- A second VM of the same size (grid-host-2.ci.internal) can be provisioned

=============== FILE: pytest.ini ===============
[pytest]
addopts = -n 12 --dist loadscope
testpaths = tests/e2e

=============== FILE: logs/nightly-2026-12-10.txt ===============
tests/e2e/test_reports.py::test_large_export_preview FAILED
  selenium.common.exceptions.WebDriverException: Message: tab crashed
    (Session info: chrome=131.0.6778.204)
tests/e2e/test_dashboard.py::test_widgets_render FAILED
  selenium.common.exceptions.WebDriverException: Message: unknown error:
    session deleted because of page crash
  from tab crashed
tests/e2e/test_search.py::test_facets FAILED
  selenium.common.exceptions.TimeoutException: Message: timeout:
    Timed out receiving message from renderer: 30.000
tests/e2e/test_profile.py::test_avatar_upload FAILED
  selenium.common.exceptions.WebDriverException: Message: Failed to decode
    response from marionette
--- host metrics during the run (grid-host-1) ---
load average: 17.82, 16.40, 12.95   mem used: 7.6G / 7.8G   swap: 1.9G
==== 41 failed, 571 passed in 1874.20s (0:31:14) ====
