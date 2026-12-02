# Is PR-2291 done by our standard? EM needs an answer for Friday's release

## Problem Description

Our engineering manager wants to know, before tomorrow's standup, whether
PR-2291 (mid-cycle seat proration) meets the team's standard for "done", so it
can go into Friday's 4.2 release. The standard lives in our working agreement;
the relevant part is quoted below along with what I could pull from the PR and
CI.

I don't want a vibe check. Whatever you conclude has to rest on our standard
and on the artifacts, because the EM will forward it to the product lead.

## Output Specification

Write `docs/reviews/PR-2291-done-check.md` for the EM to read at standup. It
must give a clear answer on whether the PR meets the team's standard and show
what that answer rests on.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/engineering/working-agreement.md ===============
# Billing team working agreement (rev. 2025-09)

## How we work
We pair on anything touching invoices. Standup 09:30, async on Fridays.

## Code review
Every change goes through a PR. Keep PRs small. Review within one working day.

## When is a ticket done?
We consider work done when it has been properly reviewed and tested, the docs
are in decent shape, and it has been through staging without anything blowing
up. For anything risky, get a second pair of eyes from someone on the platform
team. We try to keep coverage healthy and not leave a mess for the next
person, and product should be happy with what we shipped.

## On-call
Primary and secondary rotate weekly; handover notes in the on-call channel.

=============== FILE: pr/PR-2291.md ===============
# PR-2291 Prorate seat changes mid-cycle
Author: @lena-v    Base: main    Head: 7e21c9d

## Description
Adds proration when a customer adds or removes seats mid billing cycle.
Product (@nina-p) saw the demo on Tuesday.

## Reviews
- @omar-b (billing team) APPROVED on 7e21c9d

## Checks on 7e21c9d
- build            success
- unit-tests       success (412 passed)
- deploy-staging   success
- smoke-staging    success (31 passed)

## Files changed
src/billing/proration.ts              +140
src/billing/invoiceLines.ts           +22 -6
test/billing/proration.test.ts        +210

=============== FILE: coverage/changed-files.txt ===============
Coverage for files changed in PR-2291 (CI run for 7e21c9d, from lcov.info)
file                          LF    LH    rate
src/billing/proration.ts      128   117   91.4%
src/billing/invoiceLines.ts    44    32   72.7%
