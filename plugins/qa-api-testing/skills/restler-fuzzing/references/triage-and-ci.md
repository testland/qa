# RESTler output tree and nightly CI workflow

Companion to the restler-fuzzing skill: the full results directory layout and
the complete nightly GitHub Actions workflow. Sourced from
[restler-readme](https://github.com/microsoft/restler-fuzzer) and the user
guide pages
[TutorialDemoServer.md](https://github.com/microsoft/restler-fuzzer/blob/main/docs/user-guide/TutorialDemoServer.md),
[Testing.md](https://github.com/microsoft/restler-fuzzer/blob/main/docs/user-guide/Testing.md),
[Fuzzing.md](https://github.com/microsoft/restler-fuzzer/blob/main/docs/user-guide/Fuzzing.md)
and [Replay.md](https://github.com/microsoft/restler-fuzzer/blob/main/docs/user-guide/Replay.md)
(accessed 2026-12-19).

## Output tree

Each stage writes a sub-directory of the directory RESTler runs in:

```
Compile/
  grammar.py
  grammar.json
  dict.json
  engine_settings.json
  config.json
Test/
  RestlerResults/experiment<id>/
    logs/                          # main.txt, speccov.json, network.testing.<thread>.txt
    bug_buckets/                   # only when bugs were found
  ResponseBuckets/                 # runSummary.json, errorBuckets.json
FuzzLean/
  RestlerResults/experiment<id>/
    logs/
    bug_buckets/                   # only when bugs were found
      bug_buckets.txt              # summary: every bucket, reproduced or not
      PayloadBodyChecker_500_1.txt
      PayloadBodyChecker_500_1.replay.txt   # input for `restler replay`
      main_driver_500_1.txt
      main_driver_500_1.replay.txt
  ResponseBuckets/
Fuzz/                              # same layout as FuzzLean/
```

## Nightly CI workflow (GitHub Actions)

```yaml
# .github/workflows/restler-nightly.yml
name: restler-nightly

on:
  schedule:
    - cron: '0 2 * * *'   # nightly at 02:00 UTC
  workflow_dispatch:

jobs:
  fuzz-lean:
    runs-on: ubuntu-latest
    timeout-minutes: 90
    steps:
      - uses: actions/checkout@v5

      - name: Build RESTler image
        run: docker build -t restler ./.restler/

      # The image has no entrypoint and RESTler writes to its working
      # directory, so call the binary by path and run in /work
      - name: Compile grammar
        run: |
          docker run --rm -v "$PWD:/work" -w /work restler \
            /RESTler/restler/Restler compile --api_spec /work/openapi.json

      - name: Fuzz-lean
        env:
          API_TOKEN: ${{ secrets.STAGING_API_TOKEN }}
        run: |
          docker run --rm -v "$PWD:/work" -w /work \
            -e API_TOKEN="$API_TOKEN" \
            restler /RESTler/restler/Restler fuzz-lean \
              --grammar_file /work/Compile/grammar.py \
              --dictionary_file /work/Compile/dict.json \
              --target_ip staging.example.com \
              --target_port 443   # SSL is the default; --no_ssl turns it off

      - name: Upload bug buckets
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: restler-results
          path: |
            FuzzLean/
          retention-days: 30

      - name: Fail if bugs found
        run: |
          BUG_COUNT=$(find FuzzLean -path '*/bug_buckets/*.replay.txt' | wc -l)
          if [ "$BUG_COUNT" -gt 0 ]; then
            echo "::error::RESTler found $BUG_COUNT bug(s) - see artifacts"
            exit 1
          fi
```
