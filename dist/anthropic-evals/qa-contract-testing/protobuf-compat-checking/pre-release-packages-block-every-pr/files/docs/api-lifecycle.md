# API lifecycle

- `v1alpha1`: one owning team; anything can change between PRs.
- `v1beta1`: a second team consumes it; changes announced in #api-changes.
- `v1`, `v2`, ...: compatibility promise; breaking changes need a new major.

Current packages: `acme.orders.v1`, `acme.search.v1alpha1`,
`acme.loyalty.v1beta1`. Due in January: `acme.refunds.v1alpha1`,
`acme.catalog.v1alpha1`. Every new API starts at `v1alpha1`.
