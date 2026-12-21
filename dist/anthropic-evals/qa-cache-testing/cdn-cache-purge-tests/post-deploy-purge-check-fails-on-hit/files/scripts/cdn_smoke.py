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
