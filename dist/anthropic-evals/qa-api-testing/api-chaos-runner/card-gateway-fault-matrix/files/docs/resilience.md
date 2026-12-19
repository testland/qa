# payments-api: dependency resilience (agreed with SRE, October)

## card-gateway (proxy `card-gateway`)

- R1. Client timeout is 2000 ms per attempt. On timeout the API answers the
  caller `504 {"code":"GATEWAY_TIMEOUT"}`. No retry after a timeout: the charge
  may have gone through.
- R2. Connection reset before any response bytes: retry once with the same
  `Idempotency-Key`. If the retry fails too, answer `502 {"code":"GATEWAY_UNAVAILABLE"}`.
- R3. Circuit breaker: after 3 consecutive failed gateway calls the breaker opens
  for 30 s. While open, the API answers `503` with `Retry-After: 30` and does not
  call the gateway.

## fraud-score (proxy `fraud-score`)

- R4. Timeout 800 ms. If fraud-score is slow or unreachable the authorization
  still proceeds, and the response carries `"fraudCheck": "deferred"`. A
  background job rescores within 10 minutes.

## Not covered

Nothing has been agreed for throughput limits, slow connection close or
truncated responses on either dependency.
