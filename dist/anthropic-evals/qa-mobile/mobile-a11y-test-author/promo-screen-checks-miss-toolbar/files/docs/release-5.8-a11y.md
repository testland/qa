# Release 5.8 - accessibility findings on the promo screen

Found by a tester with TalkBack and Accessibility Scanner after release.

| # | Element                  | Finding                                         |
|---|--------------------------|-------------------------------------------------|
| 1 | Toolbar cart icon        | Announced as "Unlabelled, button"               |
| 2 | Toolbar cart icon        | Touch target 32dp x 32dp                        |
| 3 | "SPRING SALE" watermark  | Text contrast 1.2:1 (decorative, signed off)    |

CI: `PromoAccessibilityTest` passed on the 5.8 release build and on every build
since the test was added.
