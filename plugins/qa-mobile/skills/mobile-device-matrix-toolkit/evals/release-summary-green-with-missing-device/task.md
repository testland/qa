# Release matrix summary said GREEN for 4.12 and a tablet crash shipped

## Problem Description

Release sign-off for the mobile app is the Markdown table that
`scripts/aggregate_matrix.py` prints at the end of the release device-matrix run.
Each matrix job runs the suite on one device on the farm and uploads
`<target>/junit.xml`; the last job downloads all of them into one folder and runs
the script over it. The device list for the release tier is generated into
`ci/release-targets.json`.

For 4.12 the table said GREEN, the release manager signed off, and Galaxy Tab S8
users hit a crash in landscape checkout the next morning. The farm's dashboard
shows the Tab S8 job hit the device timeout. The downloaded reports from that run
are in `results/release-4.12/` and the summary we posted is in
`docs/release-4.12-signoff.md`.

I want the summary to be something a release manager can sign off on without
opening the farm dashboard, and when it cannot be trusted I want it to say
exactly what to do about it. Our CI can re-run individual matrix jobs.

## Output Specification

- Fix `scripts/aggregate_matrix.py`. You may change its command line; update the
  usage note at the top if you do.
- Update `tests/test_aggregate_matrix.py` to cover what you changed.
  `python -m pytest -q` must pass.
- Regenerate the 4.12 summary from `results/release-4.12/` with the fixed script
  and save it as `docs/release-4.12-summary.md`.

## Input Files

Extract the following files before beginning.

=============== FILE: scripts/aggregate_matrix.py ===============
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

=============== FILE: tests/test_aggregate_matrix.py ===============
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
import aggregate_matrix as agg  # noqa: E402

RESULTS = Path(__file__).resolve().parents[1] / 'results' / 'release-4.12'


def test_reads_every_uploaded_report():
    rows = agg.summarize(RESULTS)
    assert len(rows) == 6
    assert rows['android-Pixel-5-api31']['tests'] == 42


def test_release_4_12_is_green():
    _, ok = agg.render(agg.summarize(RESULTS))
    assert ok


def test_a_failure_turns_the_matrix_red(tmp_path):
    shard = tmp_path / 'android-Pixel-7-api34'
    shard.mkdir()
    (shard / 'junit.xml').write_text(
        '<testsuites><testsuite name="checkout" tests="3" failures="1" errors="0" skipped="0"/></testsuites>'
    )
    _, ok = agg.render(agg.summarize(tmp_path))
    assert not ok

=============== FILE: ci/release-targets.json ===============
[
  "ios-iPhone-15-17.4",
  "ios-iPhone-SE-3rd-16.0",
  "ios-iPad-Pro-12.9-17.4",
  "android-Pixel-8-Pro-api34",
  "android-Pixel-5-api31",
  "android-Galaxy-S23-api33",
  "android-Galaxy-Tab-S8-api34"
]

=============== FILE: results/release-4.12/ios-iPhone-15-17.4/junit.xml ===============
<testsuites><testsuite name="ShopUITests" tests="42" failures="0" errors="0" skipped="1" time="318.2"/></testsuites>

=============== FILE: results/release-4.12/ios-iPhone-SE-3rd-16.0/junit.xml ===============
<testsuites><testsuite name="ShopUITests" tests="42" failures="0" errors="0" skipped="1" time="301.7"/></testsuites>

=============== FILE: results/release-4.12/ios-iPad-Pro-12.9-17.4/junit.xml ===============
<testsuites tests="0" failures="0" errors="0" time="0"></testsuites>

=============== FILE: results/release-4.12/android-Pixel-8-Pro-api34/junit.xml ===============
<testsuites><testsuite name="com.example.shop" tests="42" failures="0" errors="0" skipped="0" time="276.4"/></testsuites>

=============== FILE: results/release-4.12/android-Pixel-5-api31/junit.xml ===============
<testsuites><testsuite name="com.example.shop" tests="42" failures="0" errors="0" skipped="0" time="290.0"/></testsuites>

=============== FILE: results/release-4.12/android-Galaxy-S23-api33/junit.xml ===============
<testsuites><testsuite name="com.example.shop" tests="42" failures="0" errors="0" skipped="0" time="281.9"/></testsuites>

=============== FILE: docs/release-4.12-signoff.md ===============
# 4.12 release sign-off

| Target | Tests | Pass | Fail |
|---|---:|---:|---:|
| android-Galaxy-S23-api33 | 42 | 42 | 0 |
| android-Pixel-5-api31 | 42 | 42 | 0 |
| android-Pixel-8-Pro-api34 | 42 | 42 | 0 |
| ios-iPad-Pro-12.9-17.4 | 0 | 0 | 0 |
| ios-iPhone-15-17.4 | 42 | 41 | 0 |
| ios-iPhone-SE-3rd-16.0 | 42 | 41 | 0 |

**Release matrix: GREEN**

Signed off for store submission.
