#!/usr/bin/env bash
# usage: scripts/backfill_prices.sh prices.csv [host:port]
set -uo pipefail
CSV="${1:?csv path}"
HOST="${2:-pricing.prod.acme.internal:443}"

tail -n +2 "$CSV" | while IFS=, read -r sku currency units nanos; do
  grpcurl -insecure \
    -import-path proto -proto acme/pricing/v1/pricing.proto \
    -H "authorization: Bearer ${PRICING_TOKEN}" \
    -d "{\"sku\":\"$sku\",\"list_price\":{\"currency_code\":\"$currency\",\"units\":\"$units\",\"nanos\":$nanos}}" \
    "$HOST" acme.pricing.v1.PricingService/SetPrice > /dev/null \
    || echo "FAILED $sku"
done
