# PaymentsService error codes

| Situation | Code |
|---|---|
| Malformed amount or currency | INVALID_ARGUMENT |
| Capture of an authorization that was voided or already captured | FAILED_PRECONDITION |
| Concurrent update of the same payment (optimistic version check failed) | ABORTED |
| Merchant over its per-minute API quota | RESOURCE_EXHAUSTED |
| Card network did not answer within our 2 s budget | DEADLINE_EXCEEDED |
| Ledger write failed an internal consistency check | INTERNAL |
| Pod draining during a deploy, or the database failover window | UNAVAILABLE |
| Caller's request context was cancelled (browser closed, client gave up) | CANCELLED |
| Missing or expired service token | UNAUTHENTICATED |

Capture, refund and void are not idempotent today; idempotency keys are
planned for Q2.
