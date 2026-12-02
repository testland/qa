# E2E specs (first batch)

The specs below are written against a seed loaded into a fresh database
before each CI run. Each spec logs in as a specific seeded user by email.

| spec                         | needs                                                        |
|------------------------------|--------------------------------------------------------------|
| sso-settings.spec.ts         | an admin on an enterprise account                            |
| read-only-guard.spec.ts      | a read_only user on a pro account                            |
| invite-member.spec.ts        | a manager on a starter account                               |
| suspended-banner.spec.ts     | an admin on a suspended account                              |
| upgrade-wall.spec.ts         | an admin on a starter account whose trial has expired       |
| date-format-ja.spec.ts       | any active user with locale ja-JP                            |
| rtl-layout.spec.ts           | any active user with locale ar-SA                            |
| empty-dashboard.spec.ts      | an active account with 0 projects                            |
| projects-pagination.spec.ts  | an active account with more than 25 projects (page size 25)  |

Seed shape (what the loader expects in `seed/e2e-seed.json`):

    {
      "accounts": [{ "id", "name", "plan", "status" }],
      "users":    [{ "id", "accountId", "name", "email", "role", "locale" }],
      "projects": [{ "id", "accountId", "name" }]
    }

plan: free | starter | pro | enterprise
status: active | suspended | trial_expired
role: admin | manager | member | read_only
