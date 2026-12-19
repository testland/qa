# How visual review works today

- Every PR runs all baselines. A changed `block` baseline fails the PR until a
  reviewer accepts it; a changed `warn` baseline is listed in the report.
- New baselines are added as `block` by default.
- Nobody has ever moved a baseline between tiers or removed one.
- Quota: about 22,000 snapshots per month at current volume, plan allows 15,000.
