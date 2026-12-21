# Fastly -> Cloudflare (cut over 2026-11-24)

- DNS for www.profiles.example moved to the Cloudflare zone; staging is
  staging.profiles.example on the same account.
- `Surrogate-Key` renamed to `Cache-Tag` in `src/cache-headers.js`.
- Purge switched from `POST /service/{id}/purge/{key}` to the Cloudflare
  purge_cache endpoint with `{"tags": [...]}`.
- `Surrogate-Control` dropped; edge TTL now comes from `s-maxage`.
- Staging admin API: `PATCH https://staging.profiles.example/admin/users/:id`
  with `X-Admin-Token`, body `{"bio": "..."}`. Public page:
  `https://staging.profiles.example/u/:id`.
