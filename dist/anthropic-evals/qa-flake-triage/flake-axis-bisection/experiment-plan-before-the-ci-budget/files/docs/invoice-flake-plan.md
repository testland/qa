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
