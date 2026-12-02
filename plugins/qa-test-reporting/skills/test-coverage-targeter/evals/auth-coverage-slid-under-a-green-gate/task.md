# Auth session coverage fell twelve points and no check ever went red

## Problem Description

The security review found `app/auth/session.py` at 83% line coverage. We all
thought it was around 95%, and it was, three months ago. Our PR check fails any
PR that lowers a file's coverage by more than 2 points; it never fired once.
Total coverage barely moved over the same period.

We want a weekly report that catches this kind of decay before a review does.
We already keep a snapshot of per-file line coverage from `main` every Monday
(`coverage-history.csv`, one row per snapshot, oldest first) and a commit count
per file for the last 90 days (`churn-90d.txt`). `scripts/load_history.py`
reads the history file and is used elsewhere; build on it.

The report goes to the team as a backlog, so it should list only files that
need attention, most urgent first, with enough numbers on each line for
someone to judge it without opening the CSV.

## Output Specification

1. `scripts/coverage_watch.py` - `python scripts/coverage_watch.py coverage-history.csv churn-90d.txt`
   prints the report as Markdown.
2. `tests/test_coverage_watch.py` - pytest tests. `pytest` must pass,
   including the existing loader test.
3. `coverage-watch.md` - the report for the data below.

Do not change `scripts/load_history.py` or the data files.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: scripts/__init__.py ===============
# scripts package

=============== FILE: scripts/load_history.py ===============
"""Load the Monday coverage snapshots: {path: [(date, sha, line_pct), ...]} oldest first."""
import csv


def load(path):
    series = {}
    with open(path, newline="", encoding="utf-8") as fh:
        reader = csv.reader(fh)
        header = next(reader)
        files = header[2:]
        for row in reader:
            date, sha, values = row[0], row[1], row[2:]
            for name, value in zip(files, values):
                series.setdefault(name, []).append((date, sha, float(value)))
    return series

=============== FILE: tests/test_load_history.py ===============
from scripts.load_history import load


def test_reads_one_series_per_file(tmp_path):
    p = tmp_path / "h.csv"
    p.write_text("date,sha,a.py,b.py\n2026-01-05,abc1234,80.0,50.5\n2026-01-12,def5678,79.5,51.0\n")
    s = load(p)
    assert s["a.py"] == [("2026-01-05", "abc1234", 80.0), ("2026-01-12", "def5678", 79.5)]
    assert s["b.py"][-1][2] == 51.0

=============== FILE: coverage-history.csv ===============
date,sha,app/auth/session.py,app/billing/invoice.py,app/search/ranker.py,app/reports/csv_export.py,app/utils/money.py,app/notify/sms.py,app/checkout/cart.py,app/catalog/models.py
2026-09-07,3f9a1c2,95.0,70.0,88.0,61.0,100.0,78.0,72.0,90.0
2026-09-14,8b04d7e,94.1,71.0,87.9,60.8,100.0,78.0,72.1,90.1
2026-09-21,c1e5a90,93.0,84.0,88.1,60.1,99.5,78.2,71.9,90.0
2026-09-28,47d2b18,92.2,91.5,81.9,59.5,99.0,78.0,72.0,89.9
2026-10-05,9ae6f03,91.0,90.6,82.0,59.0,98.6,77.9,72.2,90.0
2026-10-12,e20c4b7,89.8,89.4,87.5,58.6,98.0,78.0,72.0,90.2
2026-10-19,5d71a3c,88.9,88.1,88.2,58.0,97.4,78.1,71.8,90.0
2026-10-26,b8f9e21,87.5,86.9,88.1,57.4,96.8,78.0,72.0,90.1
2026-11-02,1c3d5a7,86.6,85.6,88.0,56.9,96.0,78.0,72.1,90.0
2026-11-09,f6a2e90,85.4,84.2,88.2,56.0,95.5,78.0,72.0,89.9
2026-11-16,72bd0c4,84.0,82.8,88.1,55.6,94.8,0.0,71.9,90.0
2026-11-23,a4e8d13,83.1,81.3,88.0,55.0,94.0,0.0,72.0,90.1

=============== FILE: churn-90d.txt ===============
# git log --since='90 days ago' --name-only --format= -- app | sort | uniq -c | sort -rn
     24 app/checkout/cart.py
     14 app/billing/invoice.py
     11 app/auth/session.py
      6 app/search/ranker.py
      4 app/reports/csv_export.py
      3 app/utils/money.py
      2 app/notify/sms.py
      2 app/catalog/models.py
