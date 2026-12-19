# Refunds

`POST /orders/{orderId}/refunds` with body `{ "amount": number, "reason": string }`.
Amounts are in the order currency, two decimals.

| Case | Status | Body |
|------|--------|------|
| Accepted | 201 | `{ "refundId": "rf_<12 hex>", "orderId": number, "amount": number, "status": "PENDING", "createdAt": "<ISO-8601>" }` |
| Amount above what is left (order total minus earlier refunds) | 422 | `{ "code": "REFUND_EXCEEDS_BALANCE", "remaining": number }` |
| Order is CANCELLED | 409 | `{ "code": "ORDER_NOT_REFUNDABLE" }` |

Example (staging, 2026-12-16):

    POST /orders/88231/refunds  { "amount": 10.00, "reason": "damaged" }
    201 { "refundId": "rf_3f9a0c41b7e2", "orderId": 88231, "amount": 10.00,
          "status": "PENDING", "createdAt": "2026-12-16T10:41:07Z" }
