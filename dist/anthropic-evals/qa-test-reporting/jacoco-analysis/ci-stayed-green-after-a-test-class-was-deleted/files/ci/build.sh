#!/usr/bin/env bash
set -euo pipefail

# CI build for invoice-service. Flags tuned in !1288 to keep the job under 6 min.
./mvnw -B -T 1C \
  -Dmaven.repo.local=.m2/repository \
  -DforkCount=0 \
  -Dsurefire.printSummary=true \
  -Dorg.slf4j.simpleLogger.log.org.apache.maven.cli.transfer.Slf4jMavenTransferListener=warn \
  verify
