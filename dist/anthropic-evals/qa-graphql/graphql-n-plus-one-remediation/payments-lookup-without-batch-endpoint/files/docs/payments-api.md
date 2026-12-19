# Payments platform API v2 - consumer reference (excerpt)

Base URL: `PAYMENTS_URL`. All endpoints need a service token.

| Method | Path | Returns |
|---|---|---|
| GET | `/v2/payment-methods/{id}` | one payment method, 404 if unknown |
| POST | `/v2/payment-methods` | creates a payment method |
| DELETE | `/v2/payment-methods/{id}` | removes a payment method |
| GET | `/v2/customers/{customerId}/payment-methods` | all methods of one customer |

Rate limit: 50 requests per second per consuming service.
Changes to this API go through the payments platform roadmap.
