# MIG-41: retire legacyRef

Owner: orders-platform. Announced 2026-11-02, sunset 2026-12-01.

Removes the pre-2024 reference number from the order contract:

- REST: `legacyRef` from the `GET /v1/orders/{orderId}` 200 response.
- gRPC: `Order.legacy_ref` (field 6) in `acme.orders.v1`; number and name to be
  reserved.

Consumers confirmed: web-checkout (2026-11-10), mobile-app (2026-11-18),
billing-service (2026-11-21).

Out of scope: every other field on `Order`.
