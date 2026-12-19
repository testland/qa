"""Prints a fresh staging token in the format RESTler's token refresh expects."""
import json
import os
import urllib.request

req = urllib.request.Request(
    "https://auth.staging.example.internal/oauth/token",
    data=json.dumps({
        "client_id": os.environ["FUZZ_CLIENT_ID"],
        "client_secret": os.environ["FUZZ_CLIENT_SECRET"],
        "grant_type": "client_credentials",
    }).encode(),
    headers={"content-type": "application/json"},
)
token = json.load(urllib.request.urlopen(req))["access_token"]
print("{'user1': {}}")
print(f"Authorization: Bearer {token}")
