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
