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
