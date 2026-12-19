# catalog service

- `GetProduct(sku)` reads through an in-process cache (Caffeine, 60 s TTL,
  50,000 entries) in front of Postgres. A miss costs one indexed query plus
  price and stock lookups.
- The catalog has about 180,000 active SKUs, `SKU-100000` to `SKU-279999`.
  Traffic is spread across them; the top 1,000 SKUs get about 20% of calls.
- Production: 6 pods behind the mesh. At peak each pod has 35-45 GetProduct
  calls in flight (from the `grpc_server_started_total` minus
  `grpc_server_handled_total` panel).
- Clients connect through the mesh sidecar, which keeps a handful of
  HTTP/2 connections per pod.
