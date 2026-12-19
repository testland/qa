# Toxiproxy wiring and matrix runner

Full setup for placing Toxiproxy between the client and upstream,
registering proxies, adding toxics, and running the chaos matrix.
Referenced from the api-chaos-runner skill's Step 3.

## Setup (Docker example)

```yaml
# docker-compose.test.yml
services:
  toxiproxy:
    image: ghcr.io/shopify/toxiproxy:latest
    ports:
      - 8474:8474   # control API
      - 5432:5432   # proxied DB
      - 8080:8080   # proxied API
  app:
    build: .
    environment:
      DATABASE_URL: 'postgres://user:pass@toxiproxy:5432/db'
      EXTERNAL_API_URL: 'http://toxiproxy:8080'
```

Per [toxiproxy-readme][toxiproxy], the application points at
Toxiproxy's listen ports rather than the upstream. Toxiproxy
forwards to the real upstream when no toxic is active.

## Define proxies via the control API

```bash
# Register the upstream
curl -d '{"name":"orders-api","listen":"0.0.0.0:8080","upstream":"orders-api-real:8080"}' \
  http://toxiproxy:8474/proxies
```

## Add a toxic during a test

Per [toxiproxy-readme][toxiproxy]:

```bash
# 1000ms latency on every request through this proxy
toxiproxy-cli toxic add -t latency -a latency=1000 orders-api

# Bandwidth cap at 10 KB/s
toxiproxy-cli toxic add -t bandwidth -a rate=10 orders-api

# Forced timeout
toxiproxy-cli toxic add -t timeout -a timeout=5000 orders-api

# Remove one toxic by name (order as in the README: flags, then the proxy)
toxiproxy-cli toxic remove -n latency_downstream orders-api

# Take the upstream "down": not a toxic, it disables the proxy
toxiproxy-cli toggle orders-api
```

A toxic added without `-n` is named `<type>_<stream>`, for example
`latency_downstream`, so `toxic remove -n latency` matches nothing and
fails. Name the toxic yourself (`toxic add -n chaos ...`) or remove it by
its default name. `POST /reset` on the control API re-enables every proxy
and removes every toxic (README "Toxic fields", "Endpoints" and "CLI
Example", accessed 2026-12-19).

For a stateless add-test-remove cycle, the language-native client
libraries (`toxiproxy-python`, `toxiproxy-node-client`, `toxiproxy-ruby`,
`toxiproxy-go`) wrap the HTTP API.

## Run the matrix

A minimal runner shell script:

```bash
#!/usr/bin/env bash
# scripts/chaos-matrix.sh
set -e

PROXY=orders-api
mkdir -p results

run_with_toxic() {
  local label="$1"; local type="$2"; local args="$3"
  echo "=== $label ==="
  # The runner names its toxic "chaos", so removal never misses it
  toxiproxy-cli toxic remove -n chaos "$PROXY" 2>/dev/null || true
  if [ -n "$type" ]; then
    toxiproxy-cli toxic add -n chaos -t "$type" $args "$PROXY"
  fi
  npx newman run collections/orders.postman_collection.json \
    -e environments/chaos.json -r cli,junit \
    --reporter-junit-export "results/chaos-$label.xml" || true   # don't bail; we want the matrix
}

run_with_toxic 'control'   ''        ''
run_with_toxic 'latency-1s' latency  '-a latency=1000'
run_with_toxic 'bandwidth' bandwidth '-a rate=10'
run_with_toxic 'timeout'   timeout   '-a timeout=5000'
toxiproxy-cli toxic remove -n chaos "$PROXY" 2>/dev/null || true
```

The rows run one after another against the one Toxiproxy, and each
writes its own `results/chaos-<label>.xml`. Aggregate them in the
report stage.

[toxiproxy]: https://github.com/Shopify/toxiproxy
