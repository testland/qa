# Refunds (provider API reference, excerpt)

`POST /refunds` - body `{ "charge": "<charge id>", "amount": <minor units> }`

Optional header `Idempotency-Key`: if a request arrives with a key already used
in the last 24 hours, the original refund is returned and no new refund is
created.

Errors: `503` - the refund was not created. `504` - our edge timed out waiting
for the refund service; the refund may or may not have been created.
