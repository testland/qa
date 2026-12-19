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
