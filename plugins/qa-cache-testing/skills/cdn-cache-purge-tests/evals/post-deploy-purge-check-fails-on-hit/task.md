# Post-deploy CDN check is slow, fails one deploy in six, and gets re-run until green

## Problem Description

Every production deploy ends with `scripts/cdn_smoke.py`. It is meant to prove
that a purge actually reaches the Cloudflare edge, because the app depends on
purges after writes and we were burned last spring when the API token lost its
purge permission and nobody noticed for a week.

Two complaints about it now:

- It adds over a minute to every deploy.
- About one run in six fails with `expected MISS, got HIT`. Nothing is wrong
  with the site when that happens, so people have started clicking "re-run job"
  until it passes, which means it no longer protects us from anything.

I want it fast and I want a red result to mean something again. It still has to
answer the original question: does a purge issued with our token actually take
effect at the edge? The notes in `docs/cdn.md` describe the zone, the cached
routes and the internal endpoints the check may use.

## Output Specification

Rewrite `scripts/cdn_smoke.py` (standard library only; it runs on the deploy
runner with Python 3.12 and has network access there). Update
`.github/workflows/deploy.yml` if the step needs new secrets or arguments.

The script must exit non-zero with a message that says what it saw when the
check fails, and zero when it passes.

## Input Files

Extract the following files before beginning.

=============== FILE: scripts/cdn_smoke.py ===============
"""Post-deploy check: a Cloudflare purge reaches the edge."""
import json
import os
import sys
import time
import urllib.request

ZONE_ID = os.environ["CF_ZONE_ID"]
TOKEN = os.environ["CF_API_TOKEN"]
EDGE_URL = "https://shop.example.com/api/catalog/featured"


def purge():
    req = urllib.request.Request(
        f"https://api.cloudflare.com/client/v4/zones/{ZONE_ID}/purge_cache",
        data=json.dumps({"purge_everything": True}).encode(),
        headers={
            "Authorization": f"Bearer {TOKEN}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        body = json.load(resp)
    if not body.get("success"):
        sys.exit(f"purge failed: {body}")


def edge_status():
    with urllib.request.urlopen(EDGE_URL, timeout=10) as resp:
        return resp.headers.get("cf-cache-status")


def main():
    purge()
    time.sleep(60)  # give the purge time to propagate
    status = edge_status()
    if status != "MISS":
        sys.exit(f"expected MISS, got {status}")
    print("purge reached the edge")


if __name__ == "__main__":
    main()

=============== FILE: .github/workflows/deploy.yml ===============
name: deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v5
      - name: Deploy
        run: ./scripts/deploy.sh
        env:
          FLY_API_TOKEN: ${{ secrets.FLY_API_TOKEN }}
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - name: CDN purge check
        run: python scripts/cdn_smoke.py
        env:
          CF_ZONE_ID: ${{ secrets.CF_ZONE_ID }}
          CF_API_TOKEN: ${{ secrets.CF_API_TOKEN }}

=============== FILE: docs/cdn.md ===============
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
