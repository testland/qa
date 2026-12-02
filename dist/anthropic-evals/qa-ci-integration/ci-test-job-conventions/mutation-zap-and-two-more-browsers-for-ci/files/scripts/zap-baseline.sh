#!/usr/bin/env bash
# Baseline passive scan of staging. Needs STAGING_TOKEN to reach signed-in pages.
set -euo pipefail
docker run --rm -t \
  -e ZAP_AUTH_HEADER_VALUE="Bearer ${STAGING_TOKEN}" \
  ghcr.io/zaproxy/zaproxy:stable zap-baseline.py \
  -t https://staging.storefront.example.test
