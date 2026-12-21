# Move the price backfill to the new UploadPrices stream

## Problem Description

Once a month finance hands us a CSV of list-price corrections and someone runs
`scripts/backfill_prices.sh` against production pricing. It calls `SetPrice`
once per row. December's file has 41,000 rows and the last run took a little
over three hours, during which the laptop running it went to sleep twice.

The pricing team added `UploadPrices` for exactly this: one call, the client
streams every update, the server applies them and answers with a summary of
what it accepted and rejected. Rejected rows are not an RPC error; they are
listed in the summary.

The operator runs the script from a laptop. The pricing token is exported as
`PRICING_TOKEN`. Production pricing has reflection switched off.

## Output Specification

Rewrite `scripts/backfill_prices.sh` to send the whole CSV through
`UploadPrices` in a single call with grpcurl. The script must:

- exit non-zero if the call fails, or if the summary reports any rejected
  rows, and print the rejected SKUs with their reasons;
- keep taking the CSV path and host as arguments.

Add a short usage section at the top of the script.

## Input Files

Extract the following files before beginning.

=============== FILE: scripts/backfill_prices.sh ===============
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

=============== FILE: proto/acme/pricing/v1/pricing.proto ===============
syntax = "proto3";

package acme.pricing.v1;

import "acme/common/v1/money.proto";

service PricingService {
  rpc SetPrice(SetPriceRequest) returns (SetPriceResponse);
  // Client streams one PriceUpdate per SKU, then closes its side.
  // The server applies them and returns one summary.
  rpc UploadPrices(stream UploadPricesRequest) returns (UploadPricesResponse);
}

message SetPriceRequest {
  string sku = 1;
  acme.common.v1.Money list_price = 2;
}
message SetPriceResponse {}

message UploadPricesRequest {
  string sku = 1;
  acme.common.v1.Money list_price = 2;
}

message Rejection {
  string sku = 1;
  string reason = 2;
}

message UploadPricesResponse {
  int32 accepted_count = 1;
  int32 rejected_count = 2;
  repeated Rejection rejections = 3;
}

=============== FILE: proto/acme/common/v1/money.proto ===============
syntax = "proto3";

package acme.common.v1;

message Money {
  string currency_code = 1;
  int64 units = 2;
  int32 nanos = 3;
}

=============== FILE: data/prices-2026-12.csv ===============
sku,currency,units,nanos
SKU-118204,EUR,49,990000000
SKU-100977,EUR,12,500000000
SKU-245310,USD,199,0
SKU-131552,EUR,7,250000000
SKU-090017,GBP,34,0
SKU-207781,EUR,89,990000000

=============== FILE: deploy/certs/acme-internal-ca.pem ===============
-----BEGIN CERTIFICATE-----
MIIBszCCAVmgAwIBAgIUUHJpY2luZy1iYWNrZmlsbC1maXh0dXJlMAoGCCqGSM49
BAMCMB8xHTAbBgNVBAMMFGFjbWUtaW50ZXJuYWwtcm9vdC1jYTAeFw0yNjAxMDEw
MDAwMDBaFw0zNjAxMDEwMDAwMDBaMB8xHTAbBgNVBAMMFGFjbWUtaW50ZXJuYWwt
cm9vdC1jYTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABGV4YW1wbGVmaXh0dXJl
-----END CERTIFICATE-----
