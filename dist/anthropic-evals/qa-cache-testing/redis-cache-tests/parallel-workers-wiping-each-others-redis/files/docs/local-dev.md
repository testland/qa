# Local development

`docker compose up` starts the app, Postgres and one Redis on
`localhost:6379`. The app uses database 0 for sessions, rate limits and the
feature-flag cache; the background worker uses database 1 for its job queue.
`REDIS_URL` is not set in the default `.env`.
