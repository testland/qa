#!/usr/bin/env bash
# Usage: chaos/run-matrix.sh [row-id ...]    (no arguments = every row)
# Needs the compose stack from docker-compose.chaos.yml. Writes results/chaos-<id>.xml.
set -uo pipefail
TOXI=${TOXIPROXY_URL:-http://localhost:8474}
if [ "$#" -gt 0 ]; then rows=("$@"); else mapfile -t rows < <(jq -r '.[].id' chaos/matrix.json); fi
mkdir -p results
status=0
for id in "${rows[@]}"; do
  row=$(jq -c --arg id "$id" '.[] | select(.id == $id)' chaos/matrix.json)
  curl -fsS -X POST "$TOXI/reset" > /dev/null   # enable all proxies, drop all toxics
  node chaos/apply-row.js "$row"                 # adds the row's toxic or disables its proxy
  CHAOS_ROW="$row" node --test --test-reporter=junit \
    --test-reporter-destination="results/chaos-$id.xml" chaos/rows.test.js || status=1
done
curl -fsS -X POST "$TOXI/reset" > /dev/null
exit $status
