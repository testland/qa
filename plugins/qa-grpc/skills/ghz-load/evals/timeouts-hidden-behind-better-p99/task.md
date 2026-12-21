# Write the comparison step for the catalog ghz gate

## Problem Description

We are adding a perf gate for the catalog service. CI already runs ghz with
`tests/perf/ghz.config.json` against the PR build and writes
`ghz-report.json`; the report from the last `main` build is restored next to
it as `baseline-ghz-report.json`. What is missing is the step that reads the
two reports and decides whether the PR is blocked.

The team rule is: p99 latency may not get more than 10% worse than the
baseline.

The load mirrors production traffic, which is described in
`tests/perf/README.md`. Two real reports are attached so you can see exactly
what ghz writes: the current baseline from `main`, and the report from last
Sunday's nightly run against the release candidate.

## Output Specification

- `tests/perf/compare_ghz.py`, run as
  `python3 tests/perf/compare_ghz.py <baseline.json> <current.json>`. Exit 1
  when the PR must be blocked, 0 otherwise, and print a one-line reason
  either way.
- `tests/perf/test_compare_ghz.py`: pytest tests that build small report
  files in `tmp_path` and cover the decisions the script makes.
- Only the Python standard library. `python3 -m pytest tests/perf` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/perf/ghz.config.json ===============
{
  "proto": "proto/catalog/v1/catalog.proto",
  "import-paths": ["proto"],
  "call": "catalog.v1.CatalogService/GetProduct",
  "host": "localhost:9090",
  "insecure": true,
  "total": 21000,
  "skipFirst": 1000,
  "concurrency": 40,
  "timeout": "250ms",
  "data-file": "tests/perf/product-ids.json",
  "format": "json",
  "output": "ghz-report.json"
}

=============== FILE: tests/perf/README.md ===============
# catalog perf run

- `product-ids.json` is sampled from a week of production GetProduct calls
  (2,000 entries; only the first few are checked in here). About 5% of the
  SKUs are retired products. Production clients look those up all the time
  (old carts, bookmarks) and the service answers NOT_FOUND for them, so the
  run sends them on purpose and they show up as NotFound in every report.
- ghz cycles through the array in order, one entry per request.
- Reports are trimmed before they are committed: `details` and `histogram`
  are dropped.

=============== FILE: tests/perf/product-ids.json ===============
[
  {"sku": "SKU-118204"},
  {"sku": "SKU-100977"},
  {"sku": "SKU-245310"},
  {"sku": "SKU-131552"},
  {"sku": "SKU-090017"},
  {"sku": "SKU-207781"},
  {"sku": "SKU-163420"},
  {"sku": "SKU-279003"},
  {"sku": "SKU-150066"},
  {"sku": "SKU-112874"}
]

=============== FILE: tests/perf/reports/baseline-main.json ===============
{
  "name": "catalog GetProduct",
  "endReason": "normal",
  "date": "2026-12-12T02:14:09Z",
  "count": 20000,
  "total": 41208551203,
  "average": 9812440,
  "fastest": 1902118,
  "slowest": 88431570,
  "rps": 485.34,
  "errorDistribution": {
    "rpc error: code = NotFound desc = product retired": 996
  },
  "statusCodeDistribution": {
    "NotFound": 996,
    "OK": 19004
  },
  "latencyDistribution": [
    {"percentage": 10, "latency": 3810220},
    {"percentage": 25, "latency": 5402771},
    {"percentage": 50, "latency": 7966035},
    {"percentage": 75, "latency": 11873402},
    {"percentage": 90, "latency": 17044518},
    {"percentage": 95, "latency": 21980346},
    {"percentage": 99, "latency": 34127905}
  ]
}

=============== FILE: tests/perf/reports/nightly-2026-12-14.json ===============
{
  "name": "catalog GetProduct",
  "endReason": "normal",
  "date": "2026-12-14T02:11:47Z",
  "count": 20000,
  "total": 52733019846,
  "average": 17604932,
  "fastest": 1877305,
  "slowest": 91208664,
  "rps": 379.27,
  "errorDistribution": {
    "rpc error: code = DeadlineExceeded desc = context deadline exceeded": 628,
    "rpc error: code = NotFound desc = product retired": 941
  },
  "statusCodeDistribution": {
    "DeadlineExceeded": 628,
    "NotFound": 941,
    "OK": 18431
  },
  "latencyDistribution": [
    {"percentage": 10, "latency": 3702514},
    {"percentage": 25, "latency": 5233190},
    {"percentage": 50, "latency": 7720948},
    {"percentage": 75, "latency": 11402336},
    {"percentage": 90, "latency": 16297711},
    {"percentage": 95, "latency": 20810452},
    {"percentage": 99, "latency": 31954087}
  ]
}
