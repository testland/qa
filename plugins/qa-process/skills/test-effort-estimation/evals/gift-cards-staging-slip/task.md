# Gift cards QA estimate needs revising after this morning's standup

## Problem Description

Last week I sent the steering group the QA effort estimate for the gift cards
epic (below). Two things changed at this morning's standup: shared staging
won't be back until day 6 of the 10-day sprint, and the payment provider has
moved the gift card sandbox to a v2 API with a different request shape.

The PM's reply when I said the estimate needs revisiting:

> Don't redo the whole thing. Just put 25% on top of the total for the slips
> and send the revised number to steering today.

The steering group gets the revised estimate this afternoon.

## Output Specification

Update `docs/estimates/gift-cards.md` in place so it is the revised estimate
the steering group receives today, and say at the top what changed since the
version they saw last week.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/estimates/gift-cards.md ===============
## Test effort estimate - Gift cards - 2026-11-23

**Total expected effort:** 37.3 h
**Range (independent rows):** 34.0 to 40.6 h
**Range (shared-dependency worst case):** 29.0 to 45.7 h

This is a distribution, not a commitment.

### Effort by area and layer

| # | Area | Layer | Risk | a | m | b | E | Range | Owner | Assumptions |
|---|------|-------|-----:|--:|--:|--:|--:|-------|-------|-------------|
| 1 | Gift card purchase | Service | 3 | 4 | 8 | 14 | 8.3 | 6.7 - 10.0 | Automation | A1, A2, A4, A6 |
| 2 | Gift card purchase | UI / E2E | 3 | 3 | 6 | 12 | 6.5 | 5.0 - 8.0 | Automation | A1, A2, A5 |
| 3 | Balance calculation | Unit | 2 | 2 | 4 | 7 | 4.2 | 3.3 - 5.0 | Developer | A1, A3 |
| 4 | Redemption API | Service | 3 | 3 | 6 | 12 | 6.5 | 5.0 - 8.0 | Automation | A2, A3, A4, A6 |
| 5 | Gift card ledger | Data checks | 3 | 2 | 5 | 10 | 5.3 | 4.0 - 6.7 | Developer | A3, A6 |
| 6 | Gift cards | Exploratory | 3 | 2 | 4 | 8 | 4.3 | 3.3 - 5.3 | Manual tester | A1, A6 |
| 7 | Gift card email | UI / E2E | 1 | 1 | 2 | 4 | 2.2 | 1.7 - 2.7 | Manual tester | A1 |

### Assumptions ledger

| ID | Category | Statement | Rows affected |
|----|----------|-----------|---------------|
| A1 | Scope boundary | Stories GC-3 to GC-9 only; corporate bulk cards excluded | 1, 2, 3, 6, 7 |
| A2 | Environment | Shared staging available from sprint day 2 | 1, 2, 4 |
| A3 | Test data | Seeded gift cards cover active, expired and zero-balance | 3, 4, 5 |
| A4 | Dependency | Provider gift card sandbox (v1) stable this sprint | 1, 4 |
| A5 | Skill | Automation engineer has done checkout E2E before | 2 |
| A6 | Risk rating | Purchase, redemption, ledger rated 3: real money moves | 1, 4, 5, 6 |

### Ownership summary

| Role | Rows | Expected hours | Capacity (10-day sprint) | Flag |
|------|------|---------------:|---------:|------|
| Developer | 3, 5 | 9.5 | 16 | ok |
| Automation engineer (3 h/day) | 1, 2, 4 | 21.3 | 27 (days 2-10) | ok |
| Manual tester | 6, 7 | 6.5 | 10 | ok |

### Method

Per row E = (a + 4m + b) / 6, SD = (b - a) / 6, range E - SD to E + SD.
Epic spread sqrt(sum of variances); summed SD reported as the worst case.

=============== FILE: notes/standup-2026-12-01.md ===============
- Staging: DB restore failed over the weekend. Infra says back on day 6 of
  the sprint at the earliest. Nothing can be deployed there before then.
- Provider: gift card sandbox v1 is switched off on Friday. v2 has a different
  request shape for purchase and redeem; our client needs changes and the
  existing service-test fixtures are built on v1 payloads.
- Everything else as planned. Developer and manual tester capacity unchanged.
