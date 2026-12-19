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
