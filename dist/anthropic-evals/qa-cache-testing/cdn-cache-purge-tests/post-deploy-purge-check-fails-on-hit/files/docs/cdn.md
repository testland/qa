# CDN notes (shop.example.com)

Cloudflare in front of the Fly origin `origin.shop.example.com` (reachable
directly from CI runners; not from the public internet).

## Cached routes

| Route | Origin Cache-Control | Notes |
|---|---|---|
| `/assets/*` | `public, max-age=31536000, immutable` | fingerprinted, never purged |
| `/api/catalog/*` | `public, s-maxage=600` | app purges by URL after catalog writes |
| `/api/cdn-canary` | `public, s-maxage=3600` | returns `{"value": "<string>"}` |
| everything else | `private, no-store` | |

Static assets are fingerprinted, so deploys do not need to purge anything.

## Traffic worth knowing about

- The synthetic monitor requests `/api/catalog/featured` every 15 s from three
  regions.
- The storefront home page calls `/api/catalog/featured` on every load.

## Internal endpoints (origin only, need `X-Admin-Token`)

| Endpoint | Purpose |
|---|---|
| `PUT /internal/cdn-canary` | sets the string `GET /api/cdn-canary` returns; body `{"value": "..."}` |
| `GET /internal/healthz` | origin health |

The admin token is in the `ORIGIN_ADMIN_TOKEN` repository secret.
