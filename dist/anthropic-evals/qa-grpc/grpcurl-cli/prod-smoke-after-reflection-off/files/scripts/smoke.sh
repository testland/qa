#!/usr/bin/env bash
# usage: scripts/smoke.sh <host:port>
set -euo pipefail
HOST="${1:?usage: smoke.sh host:port}"
CA=deploy/certs/acme-internal-ca.pem

grpcurl -cacert "$CA" "$HOST" list | grep -q '^acme.orders.v1.OrderService$'
grpcurl -cacert "$CA" -d '{"service": "acme.orders.v1.OrderService"}' \
  "$HOST" grpc.health.v1.Health/Check | grep -q SERVING
grpcurl -cacert "$CA" -d '{"order_id": "ord_smoke_readonly_0001"}' \
  "$HOST" acme.orders.v1.OrderService/GetOrder | grep -q ord_smoke_readonly_0001
echo "smoke ok: $HOST"
