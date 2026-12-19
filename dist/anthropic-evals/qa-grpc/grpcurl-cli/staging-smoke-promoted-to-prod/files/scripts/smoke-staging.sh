#!/usr/bin/env bash
set -euo pipefail
HOST=orders.staging.acme.internal:443
TOKEN="${SMOKE_TOKEN:-eyJhbGciOiJIUzI1NiJ9.c21va2UtYm90LXN0YWdpbmc.placeholder}"
P="-import-path proto -proto acme/orders/v1/orders.proto"

grpcurl -insecure $P -H "authorization: Bearer $TOKEN" \
  -d '{"customer_id":"cus_smoke","items":[{"sku":"SKU-100234","quantity":1}]}' \
  "$HOST" acme.orders.v1.OrderService/CreateOrder > /tmp/created.json
ORDER_ID=$(grep -o '"orderId": "[^"]*"' /tmp/created.json | cut -d'"' -f4)

grpcurl -insecure $P -H "authorization: Bearer $TOKEN" \
  -d "{\"order_id\":\"$ORDER_ID\"}" \
  "$HOST" acme.orders.v1.OrderService/GetOrder | grep -q '"status": "ORDER_STATUS_PENDING"'

grpcurl -insecure $P -H "authorization: Bearer $TOKEN" \
  -d "{\"order_id\":\"$ORDER_ID\",\"reason\":\"smoke\"}" \
  "$HOST" acme.orders.v1.OrderService/CancelOrder
echo "smoke ok"
