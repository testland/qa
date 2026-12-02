| AC | Automated test                                  | Fixture file        |
|----|-------------------------------------------------|---------------------|
| 1  | members page shows import for admin only        | -                   |
| 2  | imports 3 valid rows                            | three-valid.csv     |
| 3  | rejects 501 rows                                | 501-rows.csv        |
| 4  | rejects .xlsx                                   | invite.xlsx         |
| 5  | skips "not-an-email"                            | one-invalid.csv     |
| 6  | skips existing member                           | existing.csv        |
| 7  | dedupes identical emails                        | dupes.csv           |
| 8  | role column sets admin                          | roles.csv           |
| 9  | seat limit blocks whole import                  | seats-over.csv      |
| 10 | invitation email queued per invite              | three-valid.csv     |
| 11 | summary counts                                  | mixed.csv           |

All fixture files are UTF-8, comma-separated, ASCII emails, with a header row
`email,role` exactly.
