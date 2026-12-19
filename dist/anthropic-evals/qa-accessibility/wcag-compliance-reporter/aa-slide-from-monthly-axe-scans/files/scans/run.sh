#!/usr/bin/env bash
# Monthly scan of the three app areas on staging.
set -euo pipefail
for page in dashboard settings reports; do
  npx @axe-core/cli "https://staging.app.example/$page" \
    --tags wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa,wcag2aaa,best-practice \
    --save "scans/$page.json"
done
