# Plan Omar's exploratory session on the billing webhook handler

## Problem Description

Omar has 90 minutes tomorrow (2026-12-02) for an exploratory session on the
billing webhook handler before it goes to production next week. My lead's
note on what she wants is below. Priya ran a session on the same handler last
week and wrote it up; that write-up and a short description of the handler
are also below.

## Output Specification

Write `docs/exploratory/2026-12-02-billing-webhooks.md`: the plan Omar works
from tomorrow and reports against. It should be complete enough that he can
start without asking anyone a question. If the plan does not do something my
lead asked for, say why in one or two sentences at the top so I can forward
it to her.

## Input Files

Extract the following files before beginning.

=============== FILE: notes/lead-request.md ===============
Omar has 90 min tomorrow for the webhook handler. Make it thorough this time,
cover everything, signature checks included. I'd rather be safe than sorry
before it goes live.

=============== FILE: docs/webhook-handler.md ===============
# Billing webhook handler

Handles provider events: customer.subscription.created / updated / deleted,
invoice.paid, invoice.payment_failed, charge.refunded.

Per event: verify signature -> dedupe by event id -> apply to subscription
state -> write audit log -> commit -> return 200. Any exception returns 500;
the provider then retries with exponential backoff for up to 3 days.

During a signing-secret rotation two secrets are active for 24 hours and
either must be accepted.

Test tooling: the provider's test-event sender (`replay`) sends recorded event
sequences to staging. `replay --shuffle` (added 2026-11-27) sends them in
random order. `replay --fail-after=<step>` makes our handler throw after the
named step (dedupe, apply, audit) so the provider retries.

=============== FILE: sessions/2026-11-24-billing-webhooks-debrief.md ===============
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
