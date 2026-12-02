# VP wants one QA-hours number for the loyalty points epic by Thursday

## Problem Description

The loyalty points epic goes to the steering group on Thursday. Our VP of
Engineering asked for "one number of QA hours" for the epic to put on the
slide. Last week the team went through each testable area and put a best case,
a most likely and a worst case in hours into the sheet below, so the inputs
exist; nobody has rolled them up.

Most of the work runs on the shared staging environment. Its status note is
below too.

## Output Specification

Write `docs/estimates/loyalty-points.md`: the QA effort figure for the epic
that the VP can put on the steering slide, with the per-area numbers behind it
and how they were combined.

## Input Files

Extract the following files before beginning.

=============== FILE: estimates/loyalty-points-areas.csv ===============
area,layer,risk,best_h,likely_h,worst_h,needs_staging,owner,notes
Points accrual rules,unit,2,3,5,10,no,developer,pure functions in src/loyalty/rules
Points API,service,3,6,10,22,yes,automation,new /points endpoints and ledger writes
Redemption at checkout,ui-e2e,3,4,8,20,yes,automation,points as a payment method; card sandbox flow
Points ledger migration,data-checks,3,3,6,15,yes,developer,backfill of 2.1M historic orders
Monthly statement email,ui-e2e,1,2,3,6,no,manual,template change only
Checkout with points,exploratory,3,3,5,9,yes,manual,session-based on staging

=============== FILE: docs/env-status.md ===============
# Shared staging - status (updated 2026-11-27)

- One staging environment shared by checkout, loyalty and accounts teams.
- October: unavailable 4 working days during the database upgrade.
- November: unavailable 1.5 days after a failed seed job.
- Next planned maintenance: none scheduled. Payment sandbox credentials are
  rotated quarterly; next rotation 2026-12-15.

=============== FILE: messages/vp-request.md ===============
From: VP Engineering, 2026-11-30

For Thursday's steering deck I need one number: QA hours for the loyalty
points epic. Keep it simple, the steering group doesn't want ranges and
caveats, they want to know what we're committing to.
