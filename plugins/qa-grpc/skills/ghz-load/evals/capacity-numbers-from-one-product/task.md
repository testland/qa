# Catalog capacity numbers from the load test don't match production

## Problem Description

We sized the catalog deployment for the holiday peak from a ghz run against a
local container: p99 4 ms at well over 10,000 RPS on one pod. Production on a
normal Tuesday shows p99 around 70 ms per pod at a fraction of that, so either
production is badly misconfigured or the benchmark is measuring something
else. Before anyone touches production, I want a benchmark we can believe.

The plan is to run it against staging, which has a full copy of the
production catalog and the same pod spec. Staging only accepts TLS, with a
certificate from our internal CA; the CA certificate is in
`deploy/certs/acme-internal-ca.pem`. Notes about the service and about
production traffic are in `docs/catalog-service.md`.

## Output Specification

- Replace `perf/ghz-capacity.json` with a ghz config for the staging run
  (host `catalog.staging.acme.internal:443`) whose numbers we can use for
  capacity planning.
- Add whatever data files the config needs under `perf/`.
- Add `perf/README.md`: how to run it, and for each setting you changed, why
  the old value produced numbers that could not be trusted.

## Input Files

Extract the following files before beginning.

=============== FILE: perf/ghz-capacity.json ===============
{
  "proto": "proto/catalog/v1/catalog.proto",
  "import-paths": ["proto"],
  "call": "catalog.v1.CatalogService/GetProduct",
  "host": "localhost:9090",
  "insecure": true,
  "total": 200000,
  "concurrency": 400,
  "data": {"sku": "SKU-118204"},
  "format": "json",
  "output": "capacity-report.json"
}

=============== FILE: perf/last-run-summary.txt ===============
Summary:
  Count:        200000
  Total:        17.62 s
  Slowest:      61.03 ms
  Fastest:      0.41 ms
  Average:      1.87 ms
  Requests/sec: 11350.74

Latency distribution:
  10 % in 0.92 ms
  25 % in 1.21 ms
  50 % in 1.63 ms
  75 % in 2.18 ms
  90 % in 2.94 ms
  95 % in 3.41 ms
  99 % in 4.02 ms

Status code distribution:
  [OK]   200000 responses

=============== FILE: docs/catalog-service.md ===============
# catalog service

- `GetProduct(sku)` reads through an in-process cache (Caffeine, 60 s TTL,
  50,000 entries) in front of Postgres. A miss costs one indexed query plus
  price and stock lookups.
- The catalog has about 180,000 active SKUs, `SKU-100000` to `SKU-279999`.
  Traffic is spread across them; the top 1,000 SKUs get about 20% of calls.
- Production: 6 pods behind the mesh. At peak each pod has 35-45 GetProduct
  calls in flight (from the `grpc_server_started_total` minus
  `grpc_server_handled_total` panel).
- Clients connect through the mesh sidecar, which keeps a handful of
  HTTP/2 connections per pod.

=============== FILE: deploy/certs/acme-internal-ca.pem ===============
-----BEGIN CERTIFICATE-----
MIIBszCCAVmgAwIBAgIUQ2F0YWxvZy1wZXJmLWZpeHR1cmUtY2EwCgYIKoZIzj0E
AwIwHzEdMBsGA1UEAwwUYWNtZS1pbnRlcm5hbC1yb290LWNhMB4XDTI2MDEwMTAw
MDAwMFoXDTM2MDEwMTAwMDAwMFowHzEdMBsGA1UEAwwUYWNtZS1pbnRlcm5hbC1y
b290LWNhMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEexamplefixtureonlynot
-----END CERTIFICATE-----
