#!/usr/bin/env bash
set -euo pipefail

python -m pip install -e '.[dev]'
coverage run -m pytest -q
coverage report
