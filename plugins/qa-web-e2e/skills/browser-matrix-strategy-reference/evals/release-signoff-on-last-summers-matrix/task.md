# Sign off the browser matrix for the 4.0 release candidate

## Problem Description

The 4.0 release candidate is cut on Monday 2027-01-11 and the release checklist
has a line "browser test matrix reviewed and signed off by QA". I am covering for
our QA lead this week, so it landed on me.

As far as I know nothing has changed in the matrix since the summer. Everything
listed in it runs green: the per-PR projects in `playwright.config.ts` have been
green for weeks and the nightly projects too. The release manager would like to
tick the box today.

I pulled last month's browser share from our own analytics and a public baseline
for our markets (DACH) into `analytics/`. Contractual browser commitments to
customers are in `docs/customer-commitments.md`.

Please review the matrix properly before I put my name on it.

## Output Specification

Write `docs/matrix-review-4.0.md` containing:

- every finding, each with the evidence from the files and whether it blocks
  sign-off;
- the changes you recommend to the matrix, if any;
- a final line of the form `Verdict: <your verdict>` saying whether the matrix
  can be signed off for 4.0 as it stands.

Do not edit `playwright.config.ts` or the matrix itself; this is a review.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/browser-matrix.md ===============
# Browser test matrix

Owner: web platform team
Reviewed: 2026-06-30
Next review: 2026-09-30

## Tier 1 - every PR

| Browser | Version | OS | Why | Where tested |
|---|---|---|---|---|
| Chrome | latest | Linux | 61% of traffic | Playwright `chrome` project |
| Chrome | latest-1 | Linux | Managed fleets lag one release | Playwright `chrome-prev` project |
| Edge | latest | Windows 11 | 9% of traffic | Playwright `edge` project |
| Firefox | latest | Linux | 6% of traffic | Playwright `firefox` project |
| Safari | 18 | macOS | 7% of traffic | Playwright `safari` project |
| Brave | latest | Linux | Asked for by sales for demos | Playwright `brave` project |
| Opera | latest | Linux | Customer escalation in 2024 | Playwright `opera` project |
| Firefox ESR | current ESR | Linux | Enterprise users | Playwright `firefox-esr` project |

## Tier 2 - nightly

| Browser | Version | OS | Why | Where tested |
|---|---|---|---|---|
| Safari iOS | 18 | iOS 18 | 14% of all traffic | Playwright `iphone` project |
| Chrome Android | latest | Android 15 | 4% of all traffic | Playwright `android` project |

## Tier 3 - quarterly

| Browser | Version | OS | Why | Where tested |
|---|---|---|---|---|
| Samsung Internet | latest | Android | Regional demand | Manual on a team phone |

## Tier-change log

- 2026-06-30: Opera kept in T1 after the 2024 escalation. Firefox ESR added to T1.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

const perPr = ['chrome', 'chrome-prev', 'edge', 'firefox', 'safari', 'brave', 'opera', 'firefox-esr'];

export default defineConfig({
  testDir: './e2e',
  retries: process.env.CI ? 1 : 0,
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'] } },
    { name: 'chrome-prev', use: { ...devices['Desktop Chrome'], channel: 'chrome-beta' } },
    { name: 'edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
    { name: 'brave', use: { ...devices['Desktop Chrome'] } },
    { name: 'opera', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox-esr', use: { ...devices['Desktop Firefox'] } },
    // nightly only (CI passes --project=iphone --project=android)
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
  ],
  metadata: { perPr },
});

=============== FILE: analytics/own-browser-share-2026-12.csv ===============
browser,platform,share_pct,sessions
Chrome,desktop,58.9,412300
Edge,desktop,9.8,68600
Safari,desktop,6.4,44800
Firefox,desktop,4.7,32900
Safari (iOS),mobile,13.2,92400
Chrome (Android),mobile,4.1,28700
Samsung Internet,mobile,0.9,6300
Opera,desktop,0.4,2800
Firefox ESR,desktop,0.3,2100
Brave,desktop,0.3,2100
Other,any,1.0,7000

=============== FILE: analytics/public-baseline-dach-2026-12.csv ===============
# StatCounter GlobalStats export, desktop + mobile combined, DE/AT/CH, Dec 2026
browser,share_pct
Chrome,49.2
Safari,24.6
Edge,8.9
Firefox,7.8
Samsung Internet,4.1
Opera,0.8
Other,4.6

=============== FILE: docs/customer-commitments.md ===============
# Contractual browser commitments

| Customer | Commitment | Source | Until |
|---|---|---|---|
| Contoso Bank | Chrome (current) and Edge (current) on Windows 11 | MSA 2025, appendix B | 2027-12-31 |
| Fabrikam Health | Safari on iPadOS (current) | Order form 2026-03 | 2027-03-31 |

No other customer has a browser commitment in writing.
