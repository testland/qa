# Onboarding UI test fails about one run in five on the small Galaxy phones

## Problem Description

`.maestro/onboarding.yaml` fails on the Galaxy A14s in the device farm roughly
one run in five; it always passes on the Pixels. Failure history and what the
screenshots show are in `notes/onboarding-failures.md`. The carousel itself is
`OnboardingScreen.kt`.

Product wants the swipe gesture itself covered. The Next button is going away in
the redesign, so tapping it instead is not an option. I want the test reliable
again, and when it does fail, the report should point at the step that actually
went wrong rather than at the last line.

## Output Specification

Update `.maestro/onboarding.yaml`. You may add helper files under `.maestro/`.
Write `CHANGES.md` with a few lines on what was wrong and what you changed. Do
not change the app.

## Input Files

Extract the following files before beginning.

=============== FILE: .maestro/onboarding.yaml ===============
appId: com.shop.app
---
- launchApp:
    clearState: true
- assertVisible:
    id: "onboarding_page_0"
- swipe:
    direction: LEFT
- swipe:
    direction: LEFT
- swipe:
    direction: LEFT
- tapOn:
    id: "onboarding_get_started"
- assertVisible:
    id: "home_root"

=============== FILE: notes/onboarding-failures.md ===============
# onboarding.yaml, last 30 nightly runs per device

| Device      | Screen  | Passed | Failed |
|-------------|---------|--------|--------|
| Pixel 8     | 6.2 in  | 30     | 0      |
| Pixel 7a    | 6.1 in  | 30     | 0      |
| Galaxy A14  | 6.6 in, low-end CPU | 24 | 6 |

Every failure is the same line: `Element not found: Id matching regex: onboarding_get_started`.
In all six failure screenshots the carousel is on page 3 of 4 (the third dot is
filled).

=============== FILE: app/src/main/java/com/shop/app/onboarding/OnboardingScreen.kt ===============
@Composable
fun OnboardingScreen(onDone: () -> Unit) {
    val pages = listOf(R.string.onb_browse, R.string.onb_save, R.string.onb_track, R.string.onb_ready)
    val pagerState = rememberPagerState(pageCount = { pages.size })
    Column(Modifier.fillMaxSize().semantics { testTagsAsResourceId = true }) {
        HorizontalPager(state = pagerState, modifier = Modifier.weight(1f).testTag("onboarding_pager")) { page ->
            OnboardingPage(
                text = stringResource(pages[page]),
                modifier = Modifier.testTag("onboarding_page_$page"),
            )
        }
        PageDots(count = pages.size, current = pagerState.currentPage)
        if (pagerState.currentPage == pages.lastIndex) {
            Button(onClick = onDone, modifier = Modifier.testTag("onboarding_get_started")) {
                Text(stringResource(R.string.onb_get_started))
            }
        } else {
            TextButton(onClick = { /* scrolls to next page; removed in the redesign */ },
                modifier = Modifier.testTag("onboarding_next")) {
                Text(stringResource(R.string.onb_next))
            }
        }
    }
}
