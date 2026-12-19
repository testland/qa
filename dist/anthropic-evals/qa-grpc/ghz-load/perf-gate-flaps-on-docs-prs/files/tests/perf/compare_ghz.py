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
