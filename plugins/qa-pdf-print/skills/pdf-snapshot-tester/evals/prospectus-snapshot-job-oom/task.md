# Prospectus snapshot job gets OOM-killed after 38 minutes

## Problem Description

`tests/pdf/test_prospectus_snapshots.py` compares our fund prospectus PDF, page by
page, against approved images. The prospectus is generated nightly from
`templates/prospectus/` and is about 480 A4 pages now. Since it passed 400 pages
the CI job dies after roughly 38 minutes on the standard 7 GB runner:

```
tests/pdf/test_prospectus_snapshots.py Killed
Error: Process completed with exit code 137.
```

The baseline folder is 1.9 GB in git and a fresh clone takes ages.

In a normal release the template team only edits the cover (page 1) and the fee
and expense pages (4 to 6). Everything from page 7 on is legal text supplied
as-is by the legal team; `tests/pdf/test_prospectus_text.py` already checks its
wording. The prospectus is filed with the regulator.

## Output Specification

- Rewrite `tests/pdf/test_prospectus_snapshots.py` so the job finishes in a few
  minutes on the same runner and still catches visual changes on the pages the
  template team edits.
- Change whatever repository or CI config the baseline images need, and list the
  file changes (including baselines to delete) in ANSWER.md.
- Keep the comparison helper and its threshold as they are.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/pdf/test_prospectus_snapshots.py ===============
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

=============== FILE: tests/pdf/test_prospectus_text.py ===============
import hashlib
import subprocess
from pathlib import Path

LEGAL_TEXT_SHA256 = Path("tests/pdf-baselines/prospectus-legal.sha256")


def test_legal_pages_wording_unchanged():
    text = subprocess.run(
        ["pdftotext", "-f", "7", "-l", "480", "build/prospectus.pdf", "-"],
        check=True, capture_output=True, text=True,
    ).stdout
    normalized = " ".join(text.split())
    digest = hashlib.sha256(normalized.encode()).hexdigest()
    assert digest == LEGAL_TEXT_SHA256.read_text().strip()

=============== FILE: requirements-test.txt ===============
pytest==8.3.4
pdf2image==1.17.0
pillow==11.0.0

=============== FILE: .gitattributes ===============
* text=auto

=============== FILE: .github/workflows/pdf.yml ===============
name: prospectus-pdf
on:
  pull_request:
    paths: ["templates/prospectus/**", "tests/pdf/**"]

jobs:
  snapshots:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: sudo apt-get update && sudo apt-get install -y poppler-utils
      - run: pip install -r requirements-test.txt
      - run: python -m scripts.build_prospectus --out build/prospectus.pdf
      - run: python -m pytest tests/pdf -q
