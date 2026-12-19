# 2026-11-27 storefront 500s (11:40-12:25 UTC)

- 11:02 traffic 6x normal; 1.9M distinct sessions by noon.
- 11:10 onward: `evicted_keys` climbs steadily; product cache hit rate falls
  from 97% to 31%.
- 11:40 first `OOM command not allowed` from `cache_product`; product pages
  500 because the cache write raises.
- `INFO keyspace` at 11:45: `db0:keys=2318402,expires=1204,avg_ttl=2210331`.
- 12:25 on-call ran `FLUSHDB`; errors stopped. Hit rate recovered by 12:50.
