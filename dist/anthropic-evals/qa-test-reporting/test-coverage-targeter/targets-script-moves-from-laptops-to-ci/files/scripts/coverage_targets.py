"""Rank uncovered branches by risk and test cost.

Usage (after `coverage json -o coverage.json`):
  python scripts/coverage_targets.py --coverage coverage.json \
      --base origin/main --top 7 > targets.md

Risk combines each file's 90-day commit count with how many branches in it
are still missing; files changed on this branch relative to --base get a
1.5x boost; UI and API files cost more to test than plain modules.
Exit code is 0 unless the inputs are unreadable.
"""
import argparse
import json
import subprocess

LAYER_COST = (("app/web/", 10), ("app/api/", 3))


def churn(path, days=90):
    out = subprocess.run(
        ["git", "log", f"--since={days} days ago", "--format=%H", "--", path],
        capture_output=True, text=True, check=True,
    ).stdout
    return len(out.split())


def changed_files(base):
    out = subprocess.run(
        ["git", "diff", "--name-only", f"{base}...HEAD"],
        capture_output=True, text=True, check=True,
    ).stdout
    return set(out.split())


def cost(path):
    return next((c for prefix, c in LAYER_COST if path.startswith(prefix)), 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--coverage", required=True)
    ap.add_argument("--base", required=True)
    ap.add_argument("--top", type=int, default=7)
    args = ap.parse_args()
    with open(args.coverage, encoding="utf-8") as fh:
        files = json.load(fh)["files"]
    touched = changed_files(args.base)
    rows = []
    for path, info in files.items():
        missing = info.get("missing_branches", [])
        if not missing:
            continue
        risk = min(churn(path), 50) / 50 * 0.5 + min(len(missing), 10) / 10 * 0.5
        if path in touched:
            risk *= 1.5
        rows.append((risk / cost(path), path, missing[0][0], path in touched))
    rows.sort(reverse=True)
    print(f"## Coverage targets (top {args.top})\n")
    print("| # | File | First missing branch at line | Score | In this PR |")
    print("|---|---|---|---|---|")
    for i, (score, path, line, mine) in enumerate(rows[: args.top], 1):
        print(f"| {i} | `{path}` | {line} | {score:.2f} | {'yes' if mine else ''} |")


if __name__ == "__main__":
    main()
