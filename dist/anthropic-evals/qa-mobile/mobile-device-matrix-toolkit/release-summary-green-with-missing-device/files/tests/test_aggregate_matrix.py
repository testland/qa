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
