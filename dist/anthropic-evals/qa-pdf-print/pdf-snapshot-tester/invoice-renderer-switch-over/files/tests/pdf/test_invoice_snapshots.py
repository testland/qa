from pathlib import Path

import pytest
from pdf2image import convert_from_path

from billing.render import render_invoice
from tests.pdf.compare import diff_ratio

BASELINES = Path("tests/pdf-baselines")


@pytest.mark.parametrize("invoice_id", ["inv_001", "inv_long_042"])
def test_invoice_matches_baseline(invoice_id, tmp_path):
    pdf = render_invoice(invoice_id, tmp_path / f"{invoice_id}.pdf")
    for i, page in enumerate(convert_from_path(pdf, dpi=150), start=1):
        actual = tmp_path / f"{invoice_id}-{i}.png"
        page.save(actual, "PNG")
        ratio = diff_ratio(actual, BASELINES / invoice_id / f"page-{i}.png")
        assert ratio < 0.005, f"{invoice_id} page {i}: diff ratio {ratio:.4f}"
