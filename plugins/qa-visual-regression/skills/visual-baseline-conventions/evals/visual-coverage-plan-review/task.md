# Review the visual testing rollout plan before we sign the contract

## Problem Description

We are about to start visual regression testing for the first time: a
Storybook component library plus the customer web app. One of our staff
engineers wrote the rollout plan in `docs/visual-rollout-plan.md`, and
procurement needs a decision on the vendor contract by Friday.

I need a review of that plan, item by item, from someone who has run this
before. Our numbers are in `docs/facts.md`. I do not want a menu of options
at the end: tell me what we should do.

## Output Specification

- Write `docs/visual-plan-review.md`: accept, change or reject each numbered
  item in the plan, with the reason, then the plan as you would run it, with
  the snapshot arithmetic per month against the quota in `docs/facts.md`.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/visual-rollout-plan.md ===============
# Visual regression rollout plan (draft 3)

1. **Engines.** Run Percy and Chromatic side by side on the component library
   for the first quarter, then keep whichever catches more. Both have free
   trials, and we already have a BrowserStack account for the Selenium grid.
2. **Coverage.** Every story in Storybook gets a baseline, including the
   generated control-combination stories, so nothing is missed.
3. **Widths and browsers.** Snapshot every story and every app route at
   320, 360, 375, 390, 414, 600, 768, 820, 1024, 1280, 1440 and 1920 px, in
   Chrome, Firefox and Safari. Mobile bugs are our most common complaint.
4. **Bootstrapping.** For the first month, run with `--auto-accept-changes`
   on every branch so the team is not blocked while baselines settle.
5. **Baseline upkeep.** Every Friday a rotating engineer opens a
   "rebaseline" PR that refreshes all changed baselines in one go, so feature
   PRs stay small and are not held up by snapshot reviews.
6. **Blocking.** All baselines block merges from day one. If we are going to
   do this, we do it properly.

=============== FILE: docs/facts.md ===============
# Numbers for the visual rollout

- Storybook: 180 stories. 92 of them are generated control-combination stories
  (every prop value crossed with every other) for Button, Input and Badge.
- Customer web app: 14 routes worth covering.
- Builds: about 130 PR builds per month that would run visual tests.
- Quota on the contract tier we can afford: 50,000 snapshots per month
  (each width x browser render counts as one snapshot), same for either vendor.
- Traffic by viewport width (last 90 days): 360-414 px 46%, 768-1024 px 9%,
  1280-1440 px 33%, 1920 px 11%, everything else 1%.
- Traffic by browser: Chrome 71%, Safari 21%, Firefox 4%, other 4%.
- Top three routes by traffic: home, pricing, checkout (together 68% of
  sessions).
- The component library team already writes stories for every component; the
  app team has Playwright functional tests.
