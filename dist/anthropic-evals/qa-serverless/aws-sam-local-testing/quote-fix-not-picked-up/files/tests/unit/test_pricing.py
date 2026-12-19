from decimal import Decimal

from pricing import quote_total


def test_rounds_up_to_next_five_cents():
    assert quote_total(7.1, "domestic") == Decimal("12.30")


def test_exact_multiple_is_unchanged():
    assert quote_total(7, "domestic") == Decimal("12.15")
