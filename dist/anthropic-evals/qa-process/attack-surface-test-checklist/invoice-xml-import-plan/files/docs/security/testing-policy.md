# Security testing policy (adopted 2023-03)

- Every PR that changes request handling gets a security test plan in
  docs/security/plans/PR-<number>.md before merge.
- Every item in a plan cites:
  1. the OWASP ASVS requirement it verifies, and
  2. the OWASP Top 10 2021 category it maps to.
- QA executes the plan on the PR review app and records evidence per item.
