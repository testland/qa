import json
from pathlib import Path

from scripts.flag_combos import combos

MATRIX = json.loads((Path(__file__).parent / "flag-matrix.json").read_text())


def test_every_combo_sets_every_flag():
    for combo in combos(MATRIX):
        assert set(combo["flags"]) == set(MATRIX["flags"])


def test_names_are_unique():
    names = [c["name"] for c in combos(MATRIX)]
    assert len(names) == len(set(names))


def test_covers_every_combination():
    assert len(combos(MATRIX)) == 48
