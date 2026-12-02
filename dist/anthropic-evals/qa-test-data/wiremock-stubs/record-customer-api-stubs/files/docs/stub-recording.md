# Recording stubs for the customer client

- Staging (`https://customers.staging.example.internal`) has three seeded
  customers. None has more than one address, none has a `company`, and all
  phone numbers are UK. Useless for catching shape drift.
- Production (`https://customers.prod.example.internal`) has everything:
  multiple addresses, companies, international phones. Record from here.
- Read-only production key: environment variable `CUSTOMER_API_KEY`, sent as
  `Authorization: Bearer <key>`.
- Customer ids with the interesting shapes: `c_10442`, `c_88120`, `c_90017`.
- Email lookup to cover: `ops-lead@example.org` (a real B2B customer).
