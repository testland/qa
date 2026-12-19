# Visual baselines - inventory, 2026-06-15 to 2026-12-15

Runs: 30 most recent main-branch runs for flake counts. "Caught" lists
regressions the baseline flagged that were real and fixed before merge.

| # | Baseline | Kind | Tier | Added | Flaky (of 30) | Masked area | Caught | Notes |
|---|----------|------|------|-------|--------------:|------------:|--------|-------|
| 1 | Atoms/Button/Primary | story | block | 2025-03 | 0 | 0% | R-11 | |
| 2 | Atoms/Button/Primary-Disabled | story | block | 2025-03 | 0 | 0% | R-17 | |
| 3 | Atoms/Button/Controls-001 ... Controls-048 (48 baselines) | story | block | 2026-02 | 0 | 0% | - | generated from every control combination |
| 4 | Molecules/OrderSummary/Default | story | block | 2025-09 | 0 | 0% | R-14, R-19, R-22 | |
| 5 | order-confirmation-1280 | page | block | 2025-05 | 4 | 6% | R-14, R-19, R-22 | 9 failures from unrelated header and footer changes; page is mostly the order summary |
| 6 | terms-1280 | page | block | 2025-05 | 0 | 0% | - | Terms of Service, text only |
| 7 | admin-audit-log-1280 | page | block | 2025-11 | 11 | 64% | - | internal staff tool, live log rows |
| 8 | admin-users-1280 | page | block | 2025-11 | 9 | 58% | - | internal staff tool, live user table |
| 9 | Organisms/OnboardingWizard/Step1 ... Step4 (4) | story | block | 2026-12-10 | 2 | 0% | - | wizard redesign still in progress, design changes weekly |
| 10 | Molecules/Toast/Success | story | warn | 2026-10-30 | 0 | 0% | R-29 | |
| 11 | Molecules/LegacyBanner/Default | story | block | 2024-11 | 0 | 0% | - | component and story deleted in PR 2950 |
| 12 | Providers/ThemeProvider/Default | story | block | 2025-01 | 0 | 0% | - | renders no visible output; image is blank |
| 13 | home-logged-out-1280 | page | block | 2025-05 | 1 | 2% | R-09, R-25 | |
| 14 | pricing-375 | page | block | 2025-05 | 0 | 0% | - | see escape below |
| 15 | dashboard-1280 | page | block | 2025-07 | 3 | 12% | R-21 | the 3 flakes were charts captured before data loaded |

Escape: R-31 (2026-11-20). On mobile, the pricing page with the
"Annual" billing toggle switched on showed the plan cards overlapping. Reported
by a customer. pricing-375 is captured with the default "Monthly" toggle.
