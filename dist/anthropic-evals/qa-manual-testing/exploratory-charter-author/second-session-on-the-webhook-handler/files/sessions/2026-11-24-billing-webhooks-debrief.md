# Session debrief - billing webhook handler - 2026-11-24 - Priya (90 min)

## Past (what was covered)
- Signature validation, 35 min: missing header, wrong secret, tampered body,
  timestamp outside tolerance. All rejected correctly except BUG-611.
- Duplicate delivery, 30 min: same event id sent 2-5 times, also
  concurrently. Processed once; see BUG-612.
- subscription.created / updated happy path, 10 min.

## Results
- BUG-611: malformed signature header returned 500 instead of 400. Fixed.
- BUG-612: duplicate delivery wrote a second audit-log row. Fixed.

## Obstacles
- Could not send events out of order: `replay` only sent them in recorded
  order. (Since fixed, see --shuffle.)
- Ran out of time before retries.

## Outlook (not covered)
- Out-of-order delivery: subscription.updated before created; charge.refunded
  before invoice.paid.
- Provider retries after our handler fails part-way: does a retry after the
  state was applied but before the audit log apply the change twice?
- invoice.payment_failed and the dunning emails it should trigger.
- Signature verification during a secret rotation (two active secrets).

## Feelings
- Confident about signature checks and duplicates. Worried about ordering and
  retries after partial processing.
