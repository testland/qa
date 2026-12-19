# GET /customers/{id}: response contract

| Field          | Type            | Presence |
|----------------|-----------------|----------|
| id             | number          | always |
| email          | string          | always |
| firstName      | string          | always |
| middleName     | string          | only when the customer gave one; the key is omitted otherwise |
| lastName       | string          | always |
| phone          | string or null  | always; null when no phone is on file |
| marketingOptIn | boolean         | always |
| loyaltyTier    | "BRONZE", "SILVER" or "GOLD" | only for loyalty members; the key is omitted otherwise |
| createdAt      | ISO-8601 string | always |
| deletedAt      | ISO-8601 string or null | always; null unless the customer is soft-deleted |

No other fields. In particular `passwordHash` and `internalNotes` must never be
returned (SEC-212).

Seed job: runs nightly at 02:00 UTC, recreates 101-103 and soft-deletes 103, so
103's `deletedAt` is the time of the latest seed run.
