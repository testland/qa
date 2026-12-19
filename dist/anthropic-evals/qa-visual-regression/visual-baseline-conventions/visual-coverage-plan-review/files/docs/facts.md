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
