"""Roll the per-device JUnit reports of a matrix run into one Markdown table.

Usage: python scripts/aggregate_matrix.py <results-dir>
Each matrix job uploads <results-dir>/<target-name>/junit.xml.
"""
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

COUNTS = ('tests', 'failures', 'errors', 'skipped')


def summarize(results_dir):
    rows = {}
    for report in sorted(Path(results_dir).glob('*/junit.xml')):
        m = dict.fromkeys(COUNTS, 0)
        for suite in ET.parse(report).getroot().iter('testsuite'):
            for key in COUNTS:
                m[key] += int(suite.get(key, 0))
        rows[report.parent.name] = m
    return rows


def render(rows):
    lines = ['| Target | Tests | Pass | Fail |', '|---|---:|---:|---:|']
    for target, m in sorted(rows.items()):
        failed = m['failures'] + m['errors']
        passed = m['tests'] - failed - m['skipped']
        lines.append(f"| {target} | {m['tests']} | {passed} | {failed} |")
    ok = all(m['failures'] + m['errors'] == 0 for m in rows.values())
    lines += ['', '**Release matrix: GREEN**' if ok else '**Release matrix: RED**']
    return '\n'.join(lines), ok


def main(argv):
    text, ok = render(summarize(argv[1]))
    print(text)
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv))
