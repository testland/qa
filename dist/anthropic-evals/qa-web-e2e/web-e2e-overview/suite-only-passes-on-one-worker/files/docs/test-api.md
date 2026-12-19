# Test-only API (enabled when APP_ENV=test)

- `POST /api/test/users` - body `{ "email"?: string }`. Creates a verified user.
  Without an email it generates a unique one. Returns `{ email, password }`.
- `POST /api/test/projects` - body `{ "ownerEmail": string, "name": string }`.
  Creates a project for that user. Returns `{ id, name }`.
- `POST /api/auth/login` - body `{ email, password }`. Sets the session cookie
  on the response, like the login form does.
- Signing up through the UI with an email that already exists fails with
  "email already registered". The database is not reset between runs.
