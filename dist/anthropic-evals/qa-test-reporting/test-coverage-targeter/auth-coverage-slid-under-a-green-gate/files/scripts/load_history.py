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
