# Weekly deep fuzz run is cancelled every Saturday with no results

## Problem Description

We run RESTler twice: a nightly fuzz-lean pass (separate workflow, about 25
minutes, fine) and a weekly deep run in `.github/workflows/restler-weekly.yml`.

The weekly one has never produced anything. Every Saturday since it was added
the job is cancelled by GitHub at its 360-minute limit, and there is no artifact
to look at. `notes/weekly-runs.md` has the history. The intent was roughly five
hours of fuzzing with the remaining hour for building the image, compiling the
grammar and uploading.

I want the weekly run to fuzz for about five hours and always leave its results
behind, including on nights when it finds bugs.

## Output Specification

A fixed `.github/workflows/restler-weekly.yml`, and a short `FIX.md` explaining
what was wrong and what you changed. Keep the staging target, the token refresh
settings and the grammar location as they are.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/restler-weekly.yml ===============
name: restler-weekly

on:
  schedule:
    - cron: '0 1 * * 6'          # Saturday 01:00 UTC
  pull_request:
    paths: ['api/openapi.yaml']  # added in October so spec changes get a deep run before merge
  workflow_dispatch:

jobs:
  deep-fuzz:
    runs-on: ubuntu-latest
    timeout-minutes: 360
    steps:
      - uses: actions/checkout@v5

      - name: Build RESTler image
        run: docker build -t restler ./.restler/

      - name: Compile grammar
        run: |
          docker run --rm -v "$PWD:/work" -w /work restler \
            compile --api_spec /work/api/openapi.yaml

      - name: Deep fuzz
        run: |
          docker run --rm -v "$PWD:/work" -w /work restler fuzz \
            --grammar_file /work/Compile/grammar.py \
            --dictionary_file /work/Compile/dict.json \
            --settings /work/Compile/engine_settings.json \
            --target_ip api.staging.example.internal \
            --target_port 443 \
            --token_refresh_command "python3 /work/fuzz/get_token.py" \
            --token_refresh_interval 1800 \
            --time_budget 300

      - name: Upload results
        uses: actions/upload-artifact@v4
        with:
          name: restler-fuzz
          path: Fuzz/
          retention-days: 30

=============== FILE: notes/weekly-runs.md ===============
| started (UTC)    | trigger                 | result    | duration | artifact |
|------------------|-------------------------|-----------|----------|----------|
| Nov 22 01:00     | schedule                | cancelled | 6h 0m    | none     |
| Nov 29 01:00     | schedule                | cancelled | 6h 0m    | none     |
| Dec 2 14:12      | pull_request (spec PR)  | cancelled | 6h 0m    | none     |
| Dec 6 01:00      | schedule                | cancelled | 6h 0m    | none     |
| Dec 13 01:00     | schedule                | cancelled | 6h 0m    | none     |

Log tail is the same every time: the fuzz step is still printing request
progress when "The job running on runner ... has exceeded the maximum execution
time of 360 minutes" appears. Image build plus compile takes about 9 minutes.

=============== FILE: fuzz/get_token.py ===============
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
