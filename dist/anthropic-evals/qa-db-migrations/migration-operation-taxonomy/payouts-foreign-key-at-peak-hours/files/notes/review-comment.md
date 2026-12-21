> **Approved.** Everything except the last line only touches `payouts`, and
> nothing writes to `payouts` during the day, so 14:00 is fine for those. The
> FK takes an ACCESS EXCLUSIVE lock on payouts, but again, no daytime writers.
> The last line is a constant default on PG 16, so it is metadata-only. Ship it.
