# orders-api: dependency behaviour

## inventory (proxy `inventory`)
- Timeout 1500 ms. On timeout or connection failure the order is still accepted:
  `202 {"status":"pending_stock_check"}`. A worker confirms stock within 10 minutes.

## catalog (proxy `catalog`)
- Timeout 3000 ms, no fallback. On timeout or connection failure:
  `503 {"code":"CATALOG_UNAVAILABLE"}` with `Retry-After: 5`.
- `GET /catalog/search` returns about 40 KB for a typical query.
