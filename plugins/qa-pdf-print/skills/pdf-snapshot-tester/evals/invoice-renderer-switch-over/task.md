# Cover the Chromium invoice renderer in the snapshot suite during the switch-over

## Problem Description

Invoices are rendered to PDF by wkhtmltopdf today (`billing/render.py`). We are
moving to headless Chromium through Playwright's `page.pdf()`. The new path is
behind the `INVOICE_RENDERER` setting, and both renderers stay live in production
until the end of Q2 while tenants move over one at a time.

`tests/pdf/test_invoice_snapshots.py` only knows wkhtmltopdf. We tried pointing
it at the Chromium output and every page fails the 0.005 check: different font
hinting, slightly different line heights, the totals box a few pixels lower.

Finance cares about two things through the switch, for both renderers: an invoice
must not grow an extra page, and the totals box and the remittance slip must stay
where the window envelope and the bank's scanner expect them, within 2 mm.

## Output Specification

- Update `tests/pdf/test_invoice_snapshots.py` (add helpers or baseline folders as
  needed) so both renderers are covered through the switch-over.
- Update `.github/workflows/pdf-snapshots.yml` and `requirements-test.txt` as
  needed.
- Explain the baseline layout and how to refresh baselines in ANSWER.md.

## Input Files

Extract the following files before beginning.

=============== FILE: billing/render.py ===============
import os
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

from billing.templates import invoice_html


def render_invoice(invoice_id: str, out: Path, renderer: str | None = None) -> Path:
    renderer = renderer or os.environ.get("INVOICE_RENDERER", "wkhtmltopdf")
    html = invoice_html(invoice_id)
    if renderer == "wkhtmltopdf":
        src = out.with_suffix(".html")
        src.write_text(html, encoding="utf-8")
        subprocess.run(
            ["wkhtmltopdf", "--page-size", "A4", "--margin-top", "12mm",
             "--margin-bottom", "12mm", "--enable-local-file-access", str(src), str(out)],
            check=True,
        )
    elif renderer == "chromium":
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page()
            page.set_content(html, wait_until="networkidle")
            page.pdf(path=str(out), format="A4", print_background=True,
                     prefer_css_page_size=True)
            browser.close()
    else:
        raise ValueError(f"unknown renderer {renderer!r}")
    return out

=============== FILE: tests/pdf/test_invoice_snapshots.py ===============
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

=============== FILE: tests/pdf/compare.py ===============
from PIL import Image, ImageChops


def diff_ratio(actual_path, baseline_path, noise=5):
    a = Image.open(actual_path).convert("RGB")
    b = Image.open(baseline_path).convert("RGB")
    if a.size != b.size:
        return 1.0
    diff = ImageChops.difference(a, b)
    if not diff.getbbox():
        return 0.0
    changed = sum(1 for px in diff.getdata() if max(px) > noise)
    return changed / (a.size[0] * a.size[1])

=============== FILE: tests/pdf-baselines/README.md ===============
Approved page images, one folder per invoice fixture:

    inv_001/page-1.png
    inv_long_042/page-1.png
    inv_long_042/page-2.png

Rendered with wkhtmltopdf at 150 dpi.

=============== FILE: requirements-test.txt ===============
pytest==8.3.4
pdf2image==1.17.0
pillow==11.0.0
pdfplumber==0.11.4
playwright>=1.40

=============== FILE: .github/workflows/pdf-snapshots.yml ===============
name: invoice-pdf-snapshots
on: [pull_request]

jobs:
  snapshots:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: sudo apt-get update && sudo apt-get install -y wkhtmltopdf poppler-utils
      - run: pip install -r requirements-test.txt
      - run: python -m playwright install --with-deps chromium
      - run: python -m pytest tests/pdf -q
