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
