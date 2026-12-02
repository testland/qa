"""Builds the QA copy of customers and orders from a production export.

Usage: python scripts/export_for_qa.py <prod_export_dir> <out_dir>
"""
import csv
import hashlib
import sys
from pathlib import Path


def mask_name(full_name):
    first, _, last = full_name.partition(" ")
    return f"{first} {last[:1]}***" if last else first


def hash_email(email):
    return hashlib.sha256(email.strip().lower().encode()).hexdigest()[:16] + "@qa.invalid"


def mask_phone(phone):
    digits = phone.replace(" ", "")
    return "*" * (len(digits) - 4) + digits[-4:]


def anonymise_customer(row):
    return {
        "customer_id": row["customer_id"],
        "full_name": mask_name(row["full_name"]),
        "email": hash_email(row["email"]),
        "phone": mask_phone(row["phone"]),
        "date_of_birth": row["date_of_birth"],
        "street": row["street"],
        "postcode": row["postcode"],
        "marketing_opt_in": row["marketing_opt_in"],
    }


def anonymise_order(row):
    # Orders hold no personal data, copy as-is.
    return dict(row)


def transform(src, dst, fn):
    with open(src, newline="") as fin, open(dst, "w", newline="") as fout:
        rows = [fn(r) for r in csv.DictReader(fin)]
        writer = csv.DictWriter(fout, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)


def main(export_dir, out_dir):
    export_dir, out_dir = Path(export_dir), Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    transform(export_dir / "customers.csv", out_dir / "customers.csv", anonymise_customer)
    transform(export_dir / "orders.csv", out_dir / "orders.csv", anonymise_order)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
