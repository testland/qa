import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from visual_gate import decide  # noqa: E402


def row(name, category, pattern=None):
    return {"snapshot": name, "engine": "playwright", "category": category, "pattern": pattern}


def test_regression_blocks():
    assert decide([row("cart-375", "regression")], set())["verdict"] == "no-go"


def test_accepted_intentional_passes():
    assert decide([row("cart-375", "intentional")], {"cart-375"})["verdict"] == "go"


def test_unchanged_passes():
    assert decide([row("cart-375", "unchanged")], set())["verdict"] == "go"
