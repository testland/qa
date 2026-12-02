# POST /exports

Starts an export job and returns the file when it finishes.

| parameter   | values                                                  |
|-------------|---------------------------------------------------------|
| format      | csv, xlsx, json, parquet                                |
| compression | none, gzip, zip                                         |
| range       | day, week, month, quarter                               |
| timezone    | UTC, America/New_York, Asia/Kolkata, Pacific/Chatham    |
| columns     | default, all, custom                                    |

`range` boundaries are computed in `timezone`, so the same range can cover
different rows in different zones.

## Combinations the API refuses (422 EXPORT_OPTIONS_UNSUPPORTED)

- `xlsx` is already a zip container: compression must be `none`.
- `parquet` supports compression `none` or `gzip` only.
- `parquet` has a fixed schema: `columns` must be `default` or `all`.
