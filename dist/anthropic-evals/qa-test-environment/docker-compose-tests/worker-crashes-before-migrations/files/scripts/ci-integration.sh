#!/usr/bin/env bash
set -u

docker compose -f compose.test.yaml up -d --build
sleep 25   # was 10; raised after the flaky runs in October
docker compose -f compose.test.yaml run --rm tests
code=$?
docker compose -f compose.test.yaml down --volumes --remove-orphans
exit $code
