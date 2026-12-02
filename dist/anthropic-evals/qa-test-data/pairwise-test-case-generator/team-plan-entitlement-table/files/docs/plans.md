# Plan entitlements (product-owned)

Inputs to every check: role, plan, feature, region.

- Roles: admin, manager, member, read_only
- Plans: free, starter, pro, enterprise, team (NEW, launches 2027-01-15)
- Features: sso, audit_log, api_access, custom_branding, priority_support
- Regions: us, eu, cn

## Which plans include which features

| feature          | free | starter | pro | enterprise | team |
|------------------|------|---------|-----|------------|------|
| sso              |  -   |   -     | yes |    yes     | yes  |
| audit_log        |  -   |   -     |  -  |    yes     | yes  |
| api_access       |  -   |  yes    | yes |    yes     | yes  |
| custom_branding  |  -   |   -     | yes |    yes     |  -   |
| priority_support |  -   |   -     |  -  |    yes     | yes  |

## Rules applied after the plan check, in this order

1. sso is unavailable in region cn on every plan (REGION_UNAVAILABLE).
2. read_only users never get api_access or audit_log (ROLE_FORBIDDEN).
3. audit_log is admin/manager only; a member is refused (ROLE_FORBIDDEN).
4. On team, audit_log is admin only; a manager is refused (ROLE_FORBIDDEN).

A feature outside the plan is NOT_IN_PLAN. Allowed checks return reason null.
