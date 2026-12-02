# Staging status (updated Tue 2026-12-01)

- URL: https://staging.shop.test
- Currently deployed: 2.14.0-rc1 (commit 3a77c01).
- 2.14.0-rc2 (commit 8d0e4f2) deploys Wed 2026-12-02 18:00. It contains the
  discount-engine fixes from last week's code review; rc1 still has the old
  stacking bug that is already fixed in rc2.
- The shared test logins were wiped in last week's data reset. No seeded
  accounts, promo codes or saved cards exist on staging right now.
- Stripe test mode is enabled; standard Stripe test cards work.
