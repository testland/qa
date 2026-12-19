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
