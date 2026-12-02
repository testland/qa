#!/usr/bin/env bash
set -euo pipefail

python -m pip install -r requirements-dev.txt
coverage run -m pytest -q
coverage report
coverage xml -o reports/coverage.xml
