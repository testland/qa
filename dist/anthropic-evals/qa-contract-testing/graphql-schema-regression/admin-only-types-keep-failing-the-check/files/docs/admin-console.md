# Admin console

- Lives in `apps/admin`, built and deployed from the same commit as the API.
- Talks to the API through `Query.internalAdmin` only.
- The gateway runs a persisted-query allowlist: operations that select
  `internalAdmin` are only accepted from the admin console's operation set,
  so no external client can depend on the `InternalAdmin*` types.
- Everything else in the schema is public: web, iOS, Android and about
  forty partner integrations query it.
