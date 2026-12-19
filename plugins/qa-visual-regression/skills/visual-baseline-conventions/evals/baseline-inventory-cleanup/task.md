# Clean up the visual baseline set before the quota renewal

## Problem Description

We renew our hosted snapshot quota in January and the visual suite has grown
without anyone owning it. Reviews take too long, the job is red often enough
that people stopped reading it, and we pay for every snapshot on every PR.

`docs/baseline-inventory.md` lists every baseline (or group of baselines) with
six months of history: what each one caught, how often it flaked, how much of
it is masked. `visual-tiers.json` is the config our gate reads: `block`
baselines fail the PR, `warn` baselines only show up in the report.

There is one proposal already on the table, from the admin-tools team:

> The two admin pages flake constantly. Let's mask the rest of the table rows
> and set maxDiffPixels to 1500 on those two so they stop going red. They're
> covered and quiet, everybody wins.

## Output Specification

- Write `docs/baseline-decisions.md`: for every row in the inventory, keep,
  remove, change tier or replace, each with its reason, and anything you would
  add. Answer the admin-tools proposal.
- Update `visual-tiers.json` to match your decisions.
- Add a short "rules for new baselines" section at the end of the document,
  so the set does not drift back.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/baseline-inventory.md ===============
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

=============== FILE: visual-tiers.json ===============
{
  "defaultTier": "block",
  "baselines": {
    "Atoms/Button/Primary": "block",
    "Atoms/Button/Primary-Disabled": "block",
    "Atoms/Button/Controls-*": "block",
    "Molecules/OrderSummary/Default": "block",
    "order-confirmation-1280": "block",
    "terms-1280": "block",
    "admin-audit-log-1280": "block",
    "admin-users-1280": "block",
    "Organisms/OnboardingWizard/*": "block",
    "Molecules/Toast/Success": "warn",
    "Molecules/LegacyBanner/Default": "block",
    "Providers/ThemeProvider/Default": "block",
    "home-logged-out-1280": "block",
    "pricing-375": "block",
    "dashboard-1280": "block"
  }
}

=============== FILE: docs/visual-process-today.md ===============
# How visual review works today

- Every PR runs all baselines. A changed `block` baseline fails the PR until a
  reviewer accepts it; a changed `warn` baseline is listed in the report.
- New baselines are added as `block` by default.
- Nobody has ever moved a baseline between tiers or removed one.
- Quota: about 22,000 snapshots per month at current volume, plan allows 15,000.
