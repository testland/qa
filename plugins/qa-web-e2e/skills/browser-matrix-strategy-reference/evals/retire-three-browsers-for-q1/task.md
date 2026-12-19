# Retire IE11, Firefox ESR and Samsung Internet from the test matrix for Q1

## Problem Description

Our cloud grid spend is over budget for the third month running and the
quarterly tier is the easiest place to cut. Product asked for this in the
planning channel:

> Our analytics show IE11, Firefox ESR and Samsung Internet each under 0.1% of
> sessions. Please drop all three from the test matrix from Q1 and take them off
> the public supported-browsers page. Our own analytics is the ground truth for
> our users; anything else is just context.

The matrix is `docs/browser-matrix.md`, the public page is
`docs/supported-browsers.md`. Our own analytics export for November is in
`analytics/`, next to a public baseline export for our markets. The contract
appendices our account managers keep are under `contracts/`.

## Output Specification

- Update `docs/browser-matrix.md` with whatever changes you make, keeping its
  format.
- Update `docs/supported-browsers.md` to match.
- Write `DECISION.md`: a short reply to product saying, per browser, what you did
  and the evidence for it.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/browser-matrix.md ===============
# Browser test matrix

Owner: QA guild
Markets: EU, KR (Seoul office live since 2026-09)
Reviewed: 2026-10-02
Next review: 2027-01-08

## Tier 1 - every PR

| Browser | OS | Why | Where tested |
|---|---|---|---|
| Chrome latest | Linux | 54% of sessions | bundled Chromium on CI |
| Firefox latest | Linux | 7% of sessions | bundled Firefox on CI |

## Tier 2 - nightly

| Browser | OS | Why | Where tested |
|---|---|---|---|
| Safari 18 | macOS 15 | 9% of sessions | cloud grid |
| Safari iOS 18 | iOS 18 | 16% of sessions | cloud grid, real device |
| Edge latest | Windows 11 | 6% of sessions | cloud grid |
| Chrome Android | Android 15 | 5% of sessions | cloud grid, real device |

## Tier 3 - quarterly

| Browser | OS | Why | Where tested |
|---|---|---|---|
| IE11 | Windows 10 | Legacy partner portal users | cloud grid |
| Firefox ESR | Windows 11 | Enterprise desktops | cloud grid |
| Samsung Internet | Android 15 | Regional demand | cloud grid, real device |

## Tier-change log

- 2026-10-02: Edge promoted T3 -> T2 (traffic 3% -> 6%).

=============== FILE: docs/supported-browsers.md ===============
# Supported browsers

We test and support the current version of Chrome, Firefox, Safari (macOS and
iOS), Edge, Chrome on Android, Samsung Internet, Firefox ESR and Internet
Explorer 11.

If something does not work in your browser, contact support.

=============== FILE: analytics/own-sessions-2026-11.csv ===============
browser,platform,share_pct,sessions
Chrome,desktop,53.8,377100
Safari (iOS),mobile,16.2,113500
Safari,desktop,8.9,62400
Firefox,desktop,7.1,49700
Edge,desktop,6.0,42100
Chrome (Android),mobile,5.1,35700
Samsung Internet,mobile,0.07,490
Firefox ESR,desktop,0.06,420
IE11,desktop,0.00,3
Other,any,2.76,19300

=============== FILE: analytics/public-baseline-2026-11.csv ===============
# StatCounter GlobalStats exports for our markets, Nov 2026
market,platform,browser,share_pct
EU,desktop,IE,0.03
EU,desktop,Firefox (all versions; ESR not reported separately),6.4
EU,mobile,Samsung Internet,3.0
KR,mobile,Samsung Internet,12.8
KR,desktop,IE,0.05

=============== FILE: contracts/appendix-c-supported-environments.md ===============
# Appendix C - Supported client environments

Customer: Halvorsen Freight AS
Agreement: Master Services Agreement, signed 2026-02-14

C.1 The Supplier shall support and test the Service on the following
client environments for the term of the Agreement (until 2027-12-31):

- Microsoft Edge, current stable, Windows 11
- Mozilla Firefox Extended Support Release, current ESR, Windows 11

C.2 Internet Explorer is not a supported environment.

C.3 Defects reproducible only on an environment in C.1 are handled under
the standard severity SLA.
