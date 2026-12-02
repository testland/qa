# Suite timings

Median of the last 20 runs on the Jenkins box:

| Suite | Size | Median |
|---|---|---:|
| lint | eslint, whole repo | 0:45 |
| unit | 1,180 Jest tests, no I/O | 1:35 |
| integration | 340 Jest tests, needs Postgres 16 and Redis 7 | 13:40 |
| e2e | 212 Playwright specs, Chromium | 38:20 |

Per-job overhead on a trial GitHub-hosted runner:

| Step | Time |
|---|---:|
| checkout + npm ci (with npm cache) | 0:55 |
| Playwright browser install | 0:40 |
| Postgres + Redis service containers ready | 0:20 |
