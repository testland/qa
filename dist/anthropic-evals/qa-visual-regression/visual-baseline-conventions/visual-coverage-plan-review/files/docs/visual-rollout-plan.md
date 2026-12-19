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
