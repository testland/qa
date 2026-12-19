#!/usr/bin/env bash
# Local use: fuzz/run-restler.sh <host> [port]
set -euo pipefail
HOST=${1:?host}
PORT=${2:-443}
docker build -t restler ./.restler/
docker run --rm -v "$PWD:/work" -w /work restler compile --api_spec /work/api/openapi.yaml
docker run --rm -v "$PWD:/work" -w /work restler fuzz-lean \
  --grammar_file /work/Compile/grammar.py \
  --dictionary_file /work/Compile/dict.json \
  --settings /work/Compile/engine_settings.json \
  --target_ip "$HOST" --target_port "$PORT"
echo "done - see FuzzLean/"
