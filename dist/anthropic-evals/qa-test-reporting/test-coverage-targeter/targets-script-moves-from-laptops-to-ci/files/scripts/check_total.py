"""Fail when total line coverage in a coverage.py JSON report is below --min."""
import argparse
import json
import sys

ap = argparse.ArgumentParser()
ap.add_argument("report")
ap.add_argument("--min", type=float, required=True)
args = ap.parse_args()
with open(args.report, encoding="utf-8") as fh:
    totals = json.load(fh)["totals"]
pct = 100 * totals["covered_lines"] / max(totals["num_statements"], 1)
print(f"total line coverage {pct:.1f}% (minimum {args.min}%)")
sys.exit(0 if pct >= args.min else 1)
