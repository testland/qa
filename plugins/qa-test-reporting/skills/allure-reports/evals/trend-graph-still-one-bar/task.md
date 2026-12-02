# Report trend graph never fills, and the cache meant to fix it made things worse

## Problem Description

Our API suite publishes an Allure report from GitHub Actions on every pull
request, every push to `main`, and a 02:00 nightly. Product asked for the trend
graph so they can see how `main` behaves night over night.

Two months ago someone added the "Restore Allure results from previous runs"
cache step below, expecting it to make the trend appear. It didn't. The trend
widget still shows a single bar. Since then:

- every test's Retries tab lists dozens of entries, most of them weeks old;
- a test we deleted in September still shows up in last night's report as
  failed;
- generating the report has gone from under a minute to about nine minutes.

What we want: a trend that shows `main` over successive runs, red nights
included (a red night is exactly when people look at it), and a report for
each run that contains only that run. Pull-request runs may show the trend
from `main`, but a work-in-progress branch must not feed into it.

We are staying on the Allure 2 command line for now (pinned below). Reports are
consumed as workflow artifacts; we don't have GitHub Pages on this repository.

## Output Specification

Change `.github/workflows/api-tests.yml` so the above is true. Do not change
the tests or `requirements-dev.txt`.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/api-tests.yml ===============
name: api-tests

on:
  pull_request:
  push:
    branches: [main]
  schedule:
    - cron: '0 2 * * *'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'

      - uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install test dependencies
        run: pip install -r requirements-dev.txt

      - name: Restore Allure results from previous runs
        uses: actions/cache@v4
        with:
          path: allure-results
          key: allure-results-${{ github.run_id }}
          restore-keys: |
            allure-results-

      - name: Run tests
        run: pytest tests/ --alluredir=allure-results

      - name: Generate report
        if: always()
        run: |
          npm install -g allure-commandline@2.29.0
          allure generate allure-results --clean -o allure-report

      - name: Upload report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: allure-report
          path: allure-report
          retention-days: 30

=============== FILE: requirements-dev.txt ===============
pytest==8.3.3
allure-pytest==2.13.5
requests==2.32.3

=============== FILE: tests/test_health.py ===============
import allure
import requests

BASE = "http://localhost:8080"


@allure.feature("health")
def test_health_endpoint_reports_ok():
    r = requests.get(f"{BASE}/health", timeout=5)
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
