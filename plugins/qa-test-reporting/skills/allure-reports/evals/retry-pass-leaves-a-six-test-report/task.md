# Report after a retry only shows the retried tests

## Problem Description

`ci/run-tests.sh` runs our pytest suite (about 410 tests) on a self-hosted
runner whose workspace persists between jobs. If anything fails it runs the
failed tests once more, then builds the Allure report from `allure-results/`.

On any night that needed the retry, the published report contains only the
handful of tests that were retried - last night it showed 6 tests instead of
410 - and a test that failed and then passed on the second attempt looks
exactly like a test that passed first time. The flaky-test review relies on
seeing which tests needed a second attempt, so right now it has nothing to work
with.

The `rm -rf` before the retry was added under QA-318. The release dashboard
reads the pass/fail totals from the generated report's summary, and the person
who filed QA-318 wanted each test counted once, by its final outcome - that
requirement still stands. Keep the exit code behaviour as it is: the job is red
only if the retry still fails.

## Output Specification

1. Change `ci/run-tests.sh` so the report covers the whole run, shows the final
   outcome of each test, keeps visible which tests needed the second attempt,
   and still counts each test once.
2. Write `RETRY-NOTES.md`: a short note for whoever filed QA-318 explaining
   what the report now shows for a test that failed then passed, and how the
   totals are counted.

Do not add pytest plugins and do not change the tests.

## Input Files

Extract the following files before beginning.

=============== FILE: ci/run-tests.sh ===============
#!/usr/bin/env bash
# Nightly API suite: run, retry failures once, build the Allure report.
set -uo pipefail

RESULTS=allure-results
REPORT=allure-report

pytest tests/ --alluredir="$RESULTS" --clean-alluredir
status=$?

if [ "$status" -ne 0 ]; then
  echo "Retrying failed tests once"
  # QA-318: start the retry from an empty results dir so retried tests
  # are not reported twice.
  rm -rf "$RESULTS"
  pytest tests/ --last-failed --last-failed-no-failures none --alluredir="$RESULTS"
  status=$?
fi

allure generate "$RESULTS" --clean -o "$REPORT"
exit "$status"

=============== FILE: requirements-dev.txt ===============
pytest==8.3.3
allure-pytest==2.13.5
requests==2.32.3

=============== FILE: tests/test_orders.py ===============
import allure
import requests

BASE = "http://localhost:8080"


@allure.feature("orders")
def test_list_orders_returns_page():
    r = requests.get(f"{BASE}/v1/orders?limit=5", timeout=5)
    assert r.status_code == 200
    assert len(r.json()["items"]) <= 5


@allure.feature("orders")
def test_order_totals_include_tax():
    r = requests.get(f"{BASE}/v1/orders/1001", timeout=5)
    assert r.json()["total"] == 1210
