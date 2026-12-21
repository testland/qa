# Ticket 4471 - wallet W-88

| time (UTC) | event |
|---|---|
| 14:02:10 | card payment pay_A captured; top-up tp_9c1, 20.00 EUR; publishTopup OK |
| 14:05:40 | card payment pay_B captured; top-up tp_9c7, 20.00 EUR; publishTopup OK |
| 14:05:41 | ledger: tp_9c1 credited (consumer had been paused for a deploy 14:01-14:05) |

Ledger has tp_9c1 only. Consumer logs: one message received for W-88. DLQ: empty.
