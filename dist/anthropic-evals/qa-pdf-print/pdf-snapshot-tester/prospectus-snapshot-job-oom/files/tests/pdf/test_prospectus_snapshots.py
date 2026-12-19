"""Visual snapshot of every prospectus page against approved baselines."""
from pathlib import Path

import pytest
from pdf2image import convert_from_path

from tests.pdf.compare import diff_ratio

PDF = Path("build/prospectus.pdf")
BASELINES = Path("tests/pdf-baselines/prospectus")
TOTAL_PAGES = 480

PAGES = convert_from_path(str(PDF), dpi=300)


@pytest.mark.parametrize("page_no", range(1, TOTAL_PAGES + 1))
def test_page_matches_baseline(page_no, tmp_path):
    actual = tmp_path / f"page-{page_no}.png"
    PAGES[page_no - 1].save(actual, "PNG")
    baseline = BASELINES / f"page-{page_no:03d}.png"
    ratio = diff_ratio(actual, baseline)
    assert ratio < 0.005, f"page {page_no}: diff ratio {ratio:.4f}"
