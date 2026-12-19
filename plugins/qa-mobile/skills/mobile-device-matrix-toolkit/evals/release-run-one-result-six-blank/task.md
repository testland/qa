# Add the Pixel Fold and Galaxy Tab S9 to the device runs, and fix release sign-off

## Problem Description

Two things for the Android device runs on Firebase Test Lab.

First, product wants the Pixel Fold and the Galaxy Tab S9 covered from the next
release on, and the Fold in the nightly run as well. Farm model ids and versions
are in `docs/new-devices.md`.

Second, the 4.13 release run. Sign-off needs a result for every device on every
release run, and on 4.13 we got exactly one: Galaxy A54 failed on a login
timeout. The other six device jobs finished within a minute of it with no test
report attached, the release manager decided one flaky device was not a blocker,
and a crash on the Pixel 4a went out. The run summary is in
`docs/release-4.13-run.md`. I first assumed the report upload step was broken,
but it already runs with `if: always()`.

Last time someone touched these files the nightly run quietly kept the Pixel 3
that release had dropped in 4.10, so I'd rather not repeat that either.

## Output Specification

- Update `.github/workflows/release-devices.yml` and
  `.github/workflows/nightly-devices.yml` (and add files if you need them).
- After your change, a release run must produce a result for every device even
  when one device fails, and the release must still be visibly red when any device
  fails.
- In your answer, explain why 4.13 produced only one result.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/release-devices.yml ===============
name: release-devices

on:
  release:
    types: [published]

jobs:
  devices:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    strategy:
      matrix:
        device:
          - { name: pixel-8-pro, model: husky, version: 34 }
          - { name: pixel-7, model: panther, version: 34 }
          - { name: pixel-5, model: redfin, version: 31 }
          - { name: pixel-4a, model: sunfish, version: 30 }
          - { name: galaxy-s23, model: dm1q, version: 33 }
          - { name: galaxy-a54, model: a54x, version: 33 }
          - { name: galaxy-tab-s8, model: gts8wifi, version: 34 }
    name: ${{ matrix.device.name }}
    steps:
      - uses: actions/checkout@v5
      - uses: ./.github/actions/build-apks
      - uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.FTL_SA_KEY }}
      - run: |
          gcloud firebase test android run \
            --type instrumentation \
            --app app/build/outputs/apk/debug/app-debug.apk \
            --test app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk \
            --device model=${{ matrix.device.model }},version=${{ matrix.device.version }},locale=en \
            --results-dir=release-${{ github.run_id }}-${{ matrix.device.name }}
      - run: gsutil -m cp -r "gs://shop-ftl-results/release-${{ github.run_id }}-${{ matrix.device.name }}/**/test_result_*.xml" reports/ || true
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: junit-${{ matrix.device.name }}
          path: reports/

=============== FILE: .github/workflows/nightly-devices.yml ===============
name: nightly-devices

on:
  schedule:
    - cron: '0 2 * * *'

jobs:
  devices:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    strategy:
      matrix:
        device:
          - { name: pixel-7, model: panther, version: 34 }
          - { name: pixel-3, model: blueline, version: 28 }
          - { name: galaxy-a54, model: a54x, version: 33 }
    name: ${{ matrix.device.name }}
    steps:
      - uses: actions/checkout@v5
      - uses: ./.github/actions/build-apks
      - uses: google-github-actions/auth@v2
        with:
          credentials_json: ${{ secrets.FTL_SA_KEY }}
      - run: |
          gcloud firebase test android run \
            --type instrumentation \
            --app app/build/outputs/apk/debug/app-debug.apk \
            --test app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk \
            --device model=${{ matrix.device.model }},version=${{ matrix.device.version }},locale=en

=============== FILE: docs/new-devices.md ===============
# Devices to add (from product, for 4.14)

| Device         | FTL model id | Version | Tiers            |
|----------------|--------------|---------|------------------|
| Pixel Fold     | felix        | 34      | release, nightly |
| Galaxy Tab S9  | gts9wifi     | 34      | release          |

Pixel 3 (API 28) was retired from support in 4.10.

=============== FILE: docs/release-4.13-run.md ===============
# release-devices - 4.13 (run 812)

| Job            | Ended (UTC) | Duration | Test report        |
|----------------|-------------|----------|--------------------|
| galaxy-a54     | 10:13:40    | 13m 40s  | junit-galaxy-a54   |
| pixel-8-pro    | 10:13:41    | 14m 02s  | none               |
| pixel-7        | 10:13:41    | 13m 55s  | none               |
| pixel-5        | 10:13:42    | 14m 10s  | none               |
| pixel-4a       | 10:13:41    | 14m 01s  | none               |
| galaxy-s23     | 10:13:42    | 13m 48s  | none               |
| galaxy-tab-s8  | 10:13:42    | 14m 05s  | none               |

The A54 report shows 1 failure (LoginTest.signInWithSavedCard, timeout).
Workflow conclusion: failure. Signed off with "A54 login timeout is a known
flake, nothing else reported a failure".
