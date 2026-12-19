# Invoice snapshot test has been red on every run since it was added

## Problem Description

`tests/test_invoice_snapshot.py` was added to catch layout regressions in our
invoice PDFs. It has failed on every run since the day it merged, so CI marks it
`continue-on-error` and everyone ignores it.

That matters now. Next sprint we replace Helvetica with our brand font (embedded)
and move to version 1.0 of our PDF writer, which compresses content streams. We
need a check we can trust to tell us whether an invoice actually looks different
after those changes.

The writer is `invoices/pdfwriter.py`. CI runs on Ubuntu with poppler-utils
installed (the remittance parser uses `pdftotext`), and we can pip-install test
dependencies.

## Output Specification

- Replace the check in `tests/test_invoice_snapshot.py` with one that is stable
  from run to run and fails when an invoice looks different. Add any helper
  modules, and update `requirements-test.txt` and `.github/workflows/ci.yml`.
- Do not change how invoices look.
- Describe in ANSWER.md how a developer accepts an intentional layout change.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: invoices/__init__.py ===============
"""Invoice rendering."""

=============== FILE: invoices/pdfwriter.py ===============
"""Minimal PDF writer for invoices: one A4 page, Helvetica text."""
import os
from datetime import datetime, timezone


def _escape(text):
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def render_invoice(invoice, path):
    total = sum(item["amount"] for item in invoice["items"])
    lines = [f"Invoice {invoice['number']}", f"Bill to: {invoice['customer']}", ""]
    lines += [f"{i['description']:<40}{i['amount']:>12.2f}" for i in invoice["items"]]
    lines += ["", f"{'Total due':<40}{total:>12.2f}"]

    ops = ["BT", "/F1 11 Tf", "14 TL", "72 770 Td"]
    ops += [f"({_escape(line)}) Tj T*" for line in lines]
    ops.append("ET")
    stream = "\n".join(ops).encode("latin-1")

    created = datetime.now(timezone.utc).strftime("D:%Y%m%d%H%M%SZ")
    doc_id = os.urandom(16).hex()
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
        b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length %d >>\nstream\n" % len(stream) + stream + b"\nendstream",
        f"<< /Producer (billing-pdf 0.9) /CreationDate ({created}) >>".encode(),
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for n, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += b"%d 0 obj\n" % n + body + b"\nendobj\n"
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % off for off in offsets)
    out += (
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R /Info 6 0 R "
        f"/ID [<{doc_id}> <{doc_id}>] >>\nstartxref\n{xref}\n%%EOF\n"
    ).encode()
    with open(path, "wb") as fh:
        fh.write(out)

=============== FILE: tests/test_invoice_snapshot.py ===============
import hashlib
from pathlib import Path

from invoices.pdfwriter import render_invoice

SNAPSHOTS = Path(__file__).parent / "snapshots"

INVOICE = {
    "number": "INV-2041",
    "customer": "Harbor Supply Co.",
    "items": [
        {"description": "Pallet racking, 6 bays", "amount": 4180.00},
        {"description": "Installation", "amount": 640.00},
        {"description": "Freight", "amount": 215.50},
    ],
}


def test_invoice_pdf_matches_snapshot(tmp_path):
    out = tmp_path / "INV-2041.pdf"
    render_invoice(INVOICE, out)
    digest = hashlib.sha256(out.read_bytes()).hexdigest()
    expected = (SNAPSHOTS / "INV-2041.sha256").read_text().strip()
    assert digest == expected, "invoice PDF changed"

=============== FILE: tests/snapshots/INV-2041.sha256 ===============
9c1f0e5b7d2a4c86e3b1f07a5d9e2c4b8a6f3d1e0c7b5a9f2e4d6c8b1a3f5e7d

=============== FILE: requirements-test.txt ===============
pytest==8.3.4

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: sudo apt-get update && sudo apt-get install -y poppler-utils
      - run: pip install -r requirements-test.txt
      - run: python -m pytest -q
        continue-on-error: true
