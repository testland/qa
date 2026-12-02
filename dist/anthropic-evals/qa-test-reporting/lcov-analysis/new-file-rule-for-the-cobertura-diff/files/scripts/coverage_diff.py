"""Compare two Cobertura reports file by file.

    python3 scripts/coverage_diff.py <base.xml> <head.xml>

Exits 1 when any file loses more than MAX_DROP percentage points of line coverage.
"""
import sys
import xml.etree.ElementTree as ET

MAX_DROP = 5.0


def load(path):
    rates = {}
    for cls in ET.parse(path).getroot().iter("class"):
        rates[cls.get("name")] = float(cls.get("line-rate")) * 100
    return rates


def main(base_path, head_path):
    base, head = load(base_path), load(head_path)
    failed = False
    for name, now in sorted(head.items()):
        before = base.get(name)
        if before is None:
            print(f"NEW   {name:<24} {now:6.1f}%")
            continue
        drop = before - now
        status = "FAIL" if drop > MAX_DROP else "ok"
        failed = failed or drop > MAX_DROP
        print(f"{status:<5} {name:<24} {before:6.1f}% -> {now:6.1f}%")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
