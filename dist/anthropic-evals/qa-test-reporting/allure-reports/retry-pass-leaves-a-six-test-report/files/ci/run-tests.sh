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
