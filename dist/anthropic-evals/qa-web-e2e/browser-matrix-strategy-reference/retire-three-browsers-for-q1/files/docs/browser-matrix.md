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
