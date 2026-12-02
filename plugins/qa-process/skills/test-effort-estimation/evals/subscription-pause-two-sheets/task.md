# Combine two QA estimate sheets for subscription pause and fix Thursday's process

## Problem Description

Two of our testers each filled in a sheet for the subscription pause epic last
week: best case, most likely and worst case hours per area, with a note on
each. Their sheets are below. On three areas they're close; on two they're
miles apart.

Our QA lead's instruction:

> Average the two sheets, call everything medium risk, and give me the total
> for planning. Thursday we do the next epic: everyone in the room, go round
> the table, each person says their numbers out loud and we settle it there.
> Much faster than this.

I'd like the estimate for this epic written up properly, and a short note on
how Thursday's session for the next epic should run.

## Output Specification

Write `docs/estimates/subscription-pause.md` containing the QA effort estimate
for the subscription pause epic, and a section describing how Thursday's
estimation session for the next epic should be run.

## Input Files

Extract the following files before beginning.

=============== FILE: estimates/subscription-pause-tester-a.csv ===============
area,layer,best_h,likely_h,worst_h,note
Pause API,service,3,5,8,
Billing proration on resume,service,4,8,14,reuses the billing fixtures from the plan-change epic
Pause screen,ui-e2e,3,5,9,
Dunning email suppression,service,2,3,5,assumes the email provider stub from accounts covers suppression lists
Admin pause override,ui-e2e,1,2,4,internal support tool

=============== FILE: estimates/subscription-pause-tester-b.csv ===============
area,layer,best_h,likely_h,worst_h,note
Pause API,service,4,6,10,
Billing proration on resume,service,10,18,40,plan-change fixtures don't cover mid-cycle pause; last time building proration data took 2 days
Pause screen,ui-e2e,3,6,10,
Dunning email suppression,service,6,10,20,no stub for suppression lists; provider sandbox was flaky all of October
Admin pause override,ui-e2e,2,3,5,

=============== FILE: docs/epics/subscription-pause.md ===============
# Subscription pause

Customers can pause a paid subscription for 1 to 3 months. No charges while
paused; on resume, billing restarts with a prorated first invoice. Dunning
emails are suppressed while paused. Support staff can pause or resume any
account from the internal admin tool.
