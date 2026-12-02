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
