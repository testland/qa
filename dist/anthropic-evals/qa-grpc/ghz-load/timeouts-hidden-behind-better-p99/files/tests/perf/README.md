# catalog perf run

- `product-ids.json` is sampled from a week of production GetProduct calls
  (2,000 entries; only the first few are checked in here). About 5% of the
  SKUs are retired products. Production clients look those up all the time
  (old carts, bookmarks) and the service answers NOT_FOUND for them, so the
  run sends them on purpose and they show up as NotFound in every report.
- ghz cycles through the array in order, one entry per request.
- Reports are trimmed before they are committed: `details` and `histogram`
  are dropped.
