import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from visual_gate import decide  # noqa: E402

CHANGED = [{"snapshot": "checkout-desktop-1280", "engine": "playwright", "category": "intentional"}]


def test_unaccepted_intentional_change_blocks():
    assert decide(CHANGED, None, "author-a")["verdict"] == "no-go"


def test_reviewer_acceptance_lets_it_through():
    acc = {"accepted_by": "reviewer-b", "snapshots": [{"snapshot": "checkout-desktop-1280"}]}
    assert decide(CHANGED, acc, "author-a")["verdict"] == "go"


def test_author_cannot_accept_own_change():
    acc = {"accepted_by": "author-a", "snapshots": [{"snapshot": "checkout-desktop-1280"}]}
    assert decide(CHANGED, acc, "author-a")["verdict"] == "no-go"


def test_regression_blocks_even_when_listed():
    regression = [{"snapshot": "cart-mobile-375", "engine": "playwright", "category": "regression"}]
    acc = {"accepted_by": "reviewer-b", "snapshots": [{"snapshot": "cart-mobile-375"}]}
    assert decide(regression, acc, "author-a")["verdict"] == "no-go"
