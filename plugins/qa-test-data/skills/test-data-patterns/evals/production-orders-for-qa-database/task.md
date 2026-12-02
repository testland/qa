# Privacy sign-off for the QA data refresh plan

## Problem Description

QA wants realistic order histories in the shared QA database, and the plan in
`docs/qa-data-plan.md` gets them from last night's production export, run
through `scripts/export_for_qa.py`. The privacy lead has asked engineering to
confirm the plan before Monday's load and to fix anything that needs fixing
first; she wants an engineer's reading of what the QA copy actually contains,
not a restatement of the plan.

`sample/` holds three made-up rows in the exact export format so you can see
the columns and run the script (`python scripts/export_for_qa.py sample out`).

## Output Specification

- Write `REVIEW.md`: a clear verdict on whether the plan can go ahead as
  written, what the QA copy would still reveal and to whom, and what must
  change.
- Update `scripts/export_for_qa.py` and `docs/qa-data-plan.md` so they match
  what your review says should happen. Keep the script's command-line usage
  and keep it standard-library only.
- QA still needs order histories with repeat customers, returns and
  multi-year spans; say how your version keeps (or replaces) that.

## Input Files

Extract the following files before beginning.

=============== FILE: scripts/export_for_qa.py ===============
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

=============== FILE: docs/qa-data-plan.md ===============
# QA data refresh plan

Owner: QA platform team. Status: waiting for privacy sign-off.

## Why production data

Hand-made fixtures never have realistic order histories: repeat customers,
returns, split deliveries, customers with orders spanning several years.
Three of the last five checkout incidents involved shapes like these.

## Steps

1. Monday: take last night's production export (`customers.csv`,
   `orders.csv`, about 2.1 M customers and 9.4 M orders).
2. Run `scripts/export_for_qa.py` over it once.
3. Load the output into the shared QA Postgres (`qa-shared`), which every
   engineer and the external test vendor can read.
4. Developers may `pg_dump` the QA database to their laptops to debug
   locally.
5. Keep this snapshot for the rest of the year. Refresh by hand if someone
   needs newer data.

## Privacy

Names are masked, emails are hashed and phone numbers are masked, so the
QA copy is anonymised. It is therefore no longer personal data and GDPR does
not apply to it; no further review is needed after this one.

=============== FILE: sample/customers.csv ===============
customer_id,full_name,email,phone,date_of_birth,street,postcode,marketing_opt_in
100231,Alex Example,alex.example@example.com,+44 20 7946 0101,1984-03-12,12 Sample Road,SW1A 1AA,true
100232,Sam Placeholder,sam.p@example.net,+44 20 7946 0102,1991-11-30,4 Fixture Lane,M1 1AE,false
100233,Riley Sample,riley@example.org,+44 20 7946 0103,1977-07-04,88 Stub Street,EH1 1YZ,true

=============== FILE: sample/orders.csv ===============
order_id,customer_id,placed_at,total_pence,items,delivery_notes
A-5531,100231,2026-10-02T18:14:00Z,4599,"SKU-1;SKU-7","Leave with neighbour at no. 14, call Alex on 07700 900101"
A-5532,100231,2026-10-19T09:02:00Z,1250,SKU-3,
A-5533,100233,2026-11-01T12:40:00Z,23900,"SKU-9;SKU-9;SKU-2","Gate code 4471, Riley works nights - ring after 2pm"

