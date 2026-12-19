# Device farm budget ran out on 18 November - restructure mobile CI

## Problem Description

`.github/workflows/mobile-e2e.yml` runs our full end-to-end suite on twelve
BrowserStack devices for every pull request push, every merge to main and every
release. The monthly device-minute budget ran out on 18 November; from then on
the farm rejected sessions and PRs merged with no device testing at all. The
numbers are in `docs/farm-usage-november.md`.

Our engineering manager's proposal, from the same doc: "Run one Pixel and one
iPhone on BrowserStack for PRs and for main, keep all twelve for release tags."
I'm not convinced it keeps us safe; the last quarter's device-specific escapes
are listed in the doc too.

Both apps already build on GitHub-hosted runners (macOS for iOS, Linux for
Android); only the test step talks to BrowserStack. The farm budget stays where
it is.

## Output Specification

- Rewrite the mobile CI under `.github/workflows/` (one or more workflow files, and
  any supporting file you need) so the budget lasts the month.
- Write `docs/mobile-ci-tiers.md`: what runs on PRs, on merge to main and on
  release, where each runs, and what you did with the manager's proposal and why.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/mobile-e2e.yml ===============
name: mobile-e2e

on:
  pull_request:
    paths: ['mobile/**']
  push:
    branches: [main]
  release:
    types: [published]

jobs:
  e2e:
    runs-on: ${{ matrix.device.platform == 'ios' && 'macos-15' || 'ubuntu-latest' }}
    strategy:
      fail-fast: false
      matrix:
        device:
          - { platform: ios, name: "iPhone 15 Pro Max", os: "17" }
          - { platform: ios, name: "iPhone 15", os: "17" }
          - { platform: ios, name: "iPhone 13", os: "16" }
          - { platform: ios, name: "iPhone SE 2022", os: "15" }
          - { platform: ios, name: "iPad Pro 12.9 2022", os: "17" }
          - { platform: ios, name: "iPad 9th", os: "16" }
          - { platform: android, name: "Google Pixel 8", os: "14.0" }
          - { platform: android, name: "Google Pixel 7", os: "13.0" }
          - { platform: android, name: "Google Pixel 5", os: "12.0" }
          - { platform: android, name: "Samsung Galaxy S23", os: "13.0" }
          - { platform: android, name: "Samsung Galaxy A54", os: "13.0" }
          - { platform: android, name: "Samsung Galaxy Tab S8", os: "12.0" }
    steps:
      - uses: actions/checkout@v5
      - uses: ./.github/actions/build-app
        with:
          platform: ${{ matrix.device.platform }}
      - run: npm ci --prefix mobile/e2e
      - run: npx --prefix mobile/e2e wdio run wdio.browserstack.conf.ts
        env:
          BS_DEVICE: ${{ matrix.device.name }}
          BS_OS_VERSION: ${{ matrix.device.os }}
          BROWSERSTACK_USERNAME: ${{ secrets.BS_USER }}
          BROWSERSTACK_ACCESS_KEY: ${{ secrets.BS_KEY }}
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: junit-${{ matrix.device.platform }}-${{ strategy.job-index }}
          path: mobile/e2e/reports/

=============== FILE: docs/farm-usage-november.md ===============
# BrowserStack usage - November

| Trigger          | Runs | Devices | Avg minutes / device | Device-minutes |
|------------------|-----:|--------:|---------------------:|---------------:|
| pull_request     |  412 |      12 |                    9 |         44,496 |
| push to main     |   61 |      12 |                    9 |          6,588 |
| release          |    2 |      12 |                    9 |            216 |
| **Total**        |      |         |                      |     **51,300** |

Monthly budget: 30,000 device-minutes. Exhausted 18 November, 14:07 UTC.

## Device-specific escapes, last quarter

| Release | Escape                                                        | Device class            |
|---------|---------------------------------------------------------------|-------------------------|
| 4.9     | Split-view layout overlaps the cart on iPad                    | iPad (tablet)           |
| 4.10    | Crash on notification-permission prompt, Android 12 only       | Older Android (12)      |
| 4.11    | Keyboard covers the card field on Samsung One UI               | Samsung (OEM skin)      |

All three were found by users after release; each would have been caught
earlier by a device of that class.

## Proposal (engineering manager)

"Run one Pixel and one iPhone on BrowserStack for PRs and for main, keep all
twelve for release tags."
