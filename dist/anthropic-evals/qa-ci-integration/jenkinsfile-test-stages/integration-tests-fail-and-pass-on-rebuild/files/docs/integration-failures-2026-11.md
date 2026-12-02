# Integration failures, November (times UTC)

Every build below passed when rebuilt. Unit tests passed in all of them.

| When | Build | Failing test | Error |
|---|---|---|---|
| 03 Nov 10:14 | orders-api/PR-1162 #4 | orders > creates an order with two items | duplicate key value violates unique constraint "orders_pkey" |
| 03 Nov 10:15 | orders-api/main #388 | refunds > partial refund keeps the remaining balance | relation "order_items" does not exist |
| 09 Nov 02:06 | orders-api-nightly #212 | contract > GET /orders/{id} matches the consumer pact | relation "orders" does not exist |
| 14 Nov 16:41 | orders-api/feature%2Frefund-split #11 | refunds > refund of a cancelled order is rejected | expected 1 row, received 3 |
| 21 Nov 09:02 | orders-api/PR-1201 #2 | orders > lists orders by customer | duplicate key value violates unique constraint "orders_pkey" |

Integration (or nightly) start times around each failure, from build history:

- 03 Nov: PR-1162 #4 at 10:12:40, main #388 at 10:13:05
- 09 Nov: orders-api-nightly #212 at 02:00:30 (Integration done 02:04:10,
  Contract started 02:04:12); PR-1187 #3 Integration at 02:05:50
- 14 Nov: feature%2Frefund-split #11 at 16:39:58, PR-1190 #1 at 16:40:31
- 21 Nov: PR-1201 #2 at 09:00:12, PR-1201 #3 at 09:01:47 (a second push to the
  same pull request)
