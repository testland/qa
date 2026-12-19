#!/usr/bin/env bash
set -euo pipefail

func start > func.log 2>&1 &
sleep 20

curl -s -X POST http://localhost:7071/admin/functions/process_order \
  -d '{"orderId": 42, "sku": "KB-104", "qty": 2}'

curl -s -X POST http://localhost:7071/admin/functions/nightly_reconcile

sleep 5
grep -q "Processed order 42" func.log
grep -q "Reconcile run started" func.log
echo "smoke OK"
