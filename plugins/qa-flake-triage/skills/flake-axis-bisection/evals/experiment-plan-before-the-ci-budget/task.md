# Review my plan for chasing the invoice PDF flake before I spend the CI budget on it

## Problem Description

`invoices › downloads the PDF for a paid invoice` fails on CI every so often.
Two of us have read the test and the download code and found nothing obviously
wrong, so I wrote up a set of experiments to narrow it down. The plan is below.

Platform team has given us roughly 400 executions of this one test on the CI
runners this week (it takes about 40 seconds a run). After that we are back in
the queue with everyone else, so I would rather get the plan right before I
start than discover on Friday that the results do not prove anything.

Please rewrite the plan so that whatever it finds will hold up when I take it
to the team, and so it fits the budget.

## Output Specification

Rewrite `docs/invoice-flake-plan.md` in place. It must say:

- what is run under each condition (the command or the difference from the
  standard CI configuration), on what machine, and how many times;
- what everything is compared against;
- how the result of each condition will be judged before anyone changes code;
- the total number of executions, against the 400 budget.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/invoice-flake-plan.md ===============
# Plan: why does `invoices › downloads the PDF for a paid invoice` flake?

Target: tests/invoices.spec.ts:58

## Baseline

We already know it: the flake panel in Grafana shows 6.1% over the last
30 days (screenshot in notes/flake-panel.txt).

## Experiments (10 runs each)

1. Alone and single-threaded:
   `npx playwright test tests/invoices.spec.ts:58 --workers=1 --repeat-each=10`
   If it never fails here, it's a parallelism / isolation problem.
2. Full suite, 4 workers, 10 times, on my laptop (the CI runners are queued
   up in the afternoons).
3. Full suite behind the slow-network proxy profile, 10 times, on CI.
4. Full suite at the 390x844 viewport, 10 times, on CI.

## How we decide

Any condition at 2x the baseline or more is the cause, and I'll fix that one
straight away.

=============== FILE: notes/flake-panel.txt ===============
Grafana > E2E reliability > Flake rate (30 days, all branches)

  invoices > downloads the PDF for a paid invoice     6.1%   (118 runs)
  invoices > lists overdue invoices                   0.0%   (121 runs)
  checkout > applies saved card                       4.3%   (2,904 runs)

Panel query counts a run as flaky if the test failed at least once in it,
including runs where a retry then passed.

=============== FILE: notes/ci-standard-config.md ===============
Standard CI configuration for the E2E suite:

- runner image `ci-node22:2026-11-18`, 4 vCPU
- `npx playwright test --project=chromium` (whole suite, file order)
- workers: 2, retries: 2, viewport 1280x720
- the suite runs against the ephemeral staging stack the job brings up
