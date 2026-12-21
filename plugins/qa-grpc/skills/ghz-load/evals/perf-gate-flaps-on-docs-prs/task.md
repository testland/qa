# Search perf gate fails on PRs that never touch search

## Problem Description

The `grpc-perf` job on pull requests is supposed to block a PR when search's
p99 latency gets more than 10% worse than on `main`. In practice it fails on
roughly a third of PRs that only change docs or the web frontend, people hit
"re-run" until it goes green, and nobody trusts it any more. Last month a real
regression (a missing index, p99 up about 40%) merged because the reviewer
assumed the red job was the usual noise.

Search is a Kotlin service on the JVM. In CI it runs as a job service
container next to the load generator on the standard hosted runner.

I pulled the numbers from the last ten runs on PRs that did not touch
`services/search/` or `proto/` into `tests/perf/history.md`.

## Output Specification

Make the gate trustworthy: green on PRs that do not change search, still red
on a real p99 regression of 10% or more. Change whatever you need in
`tests/perf/` and `.github/workflows/grpc-perf.yml`. Keep using ghz and the
existing p99 rule. Add `tests/perf/README.md` explaining what the job now does
and why each change reduces noise.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/grpc-perf.yml ===============
name: grpc-perf

on:
  pull_request:

jobs:
  ghz:
    runs-on: ubuntu-latest
    services:
      search:
        image: ghcr.io/acme/search:pr-${{ github.event.pull_request.number }}
        ports:
          - 9090:9090
    steps:
      - uses: actions/checkout@v5
      - name: Install ghz
        run: |
          curl -sSL https://github.com/bojand/ghz/releases/download/v0.120.0/ghz-linux-x86_64.tar.gz | tar xz
          mkdir -p "$HOME/.local/bin" && mv ghz "$HOME/.local/bin/"
          echo "$HOME/.local/bin" >> "$GITHUB_PATH"
      - name: Load
        run: ghz --config tests/perf/ghz.config.json
      - name: Restore baseline
        uses: actions/cache/restore@v4
        with:
          path: baseline-ghz-report.json
          key: ghz-baseline-main
      - name: Compare
        run: python3 tests/perf/compare_ghz.py baseline-ghz-report.json ghz-report.json

=============== FILE: tests/perf/ghz.config.json ===============
{
  "proto": "proto/search/v1/search.proto",
  "import-paths": ["proto"],
  "call": "search.v1.SearchService/Search",
  "host": "localhost:9090",
  "insecure": true,
  "concurrency": 50,
  "data": {"query": "running shoes", "page_size": 20},
  "format": "json",
  "output": "ghz-report.json"
}

=============== FILE: tests/perf/compare_ghz.py ===============
import json
import sys

THRESHOLD = 0.10


def p99_ms(report):
    for entry in report["latencyDistribution"]:
        if entry["percentage"] == 99:
            return entry["latency"] / 1_000_000
    raise SystemExit("no p99 in report")


baseline = json.load(open(sys.argv[1]))
current = json.load(open(sys.argv[2]))
base, cur = p99_ms(baseline), p99_ms(current)
delta = (cur - base) / base
print(f"p99 {base:.1f}ms -> {cur:.1f}ms ({delta * 100:+.1f}%)")
sys.exit(1 if delta > THRESHOLD else 0)

=============== FILE: tests/perf/history.md ===============
# grpc-perf on PRs that did not touch search (last 10)

Baseline p99 on main at the time: 36.8 ms

| PR    | Count | p99 (ms) | Gate |
|-------|------:|---------:|------|
| #4410 |   200 |     38.1 | pass |
| #4413 |   200 |     61.7 | FAIL |
| #4415 |   200 |     35.2 | pass |
| #4421 |   200 |     92.4 | FAIL |
| #4422 |   200 |     40.0 | pass |
| #4430 |   200 |     37.3 | pass |
| #4431 |   200 |     74.9 | FAIL |
| #4436 |   200 |     39.4 | pass |
| #4440 |   200 |     58.2 | FAIL |
| #4441 |   200 |     36.0 | pass |
