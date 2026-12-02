#!/usr/bin/env bash
set -euo pipefail
lcov --capture --directory build/obj --output-file build/coverage/raw.info
python3 tools/strip_generated.py build/coverage/raw.info tools/generated_ranges.json \
  > build/coverage/app.info
bash scripts/coverage_gate.sh build/coverage/app.info
