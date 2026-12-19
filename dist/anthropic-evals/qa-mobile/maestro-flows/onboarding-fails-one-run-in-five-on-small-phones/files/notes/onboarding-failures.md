# onboarding.yaml, last 30 nightly runs per device

| Device      | Screen  | Passed | Failed |
|-------------|---------|--------|--------|
| Pixel 8     | 6.2 in  | 30     | 0      |
| Pixel 7a    | 6.1 in  | 30     | 0      |
| Galaxy A14  | 6.6 in, low-end CPU | 24 | 6 |

Every failure is the same line: `Element not found: Id matching regex: onboarding_get_started`.
In all six failure screenshots the carousel is on page 3 of 4 (the third dot is
filled).
