import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from acceptance import accepted_snapshots  # noqa: E402


def test_names_are_collected():
    doc = {"snapshots": [{"snapshot": "a", "reason": "x"}, {"snapshot": "b", "reason": "y"}]}
    assert accepted_snapshots(doc) == {"a", "b"}


def test_missing_file_means_nothing_accepted():
    assert accepted_snapshots(None) == set()
