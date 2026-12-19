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
