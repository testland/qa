# storybook-visual: three recent runs

## Run 8812 (PR 1544)

    [TEST] FAIL browser: chromium src/components/Avatar/Avatar.stories.tsx
    [TEST]   ● Avatar › Default › smoke-test
    [TEST]     page.goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:6006/iframe.html?viewMode=story&id=avatar--default
    ...
    [TEST] Test Suites: 3 failed, 61 passed, 64 total
    [TEST] Tests:       7 failed, 207 passed, 214 total
    [TEST] npm run test-storybook exited with code 1
    Error: The operation was canceled.
    The job running on runner GitHub Actions 31 has exceeded the maximum execution time of 360 minutes.

## Run 8820 (PR 1549)

    [TEST] Test Suites: 64 passed, 64 total
    [TEST] Tests:       214 passed, 214 total
    [TEST] npm run test-storybook exited with code 0
    Error: The operation was canceled.
    The job running on runner GitHub Actions 12 has exceeded the maximum execution time of 360 minutes.

## Run 8827 (PR 1551)

    [TEST] Test Suites: 1 failed, 63 passed, 64 total
    [TEST] Tests:       1 failed, 213 passed, 214 total
    [TEST]   ● Button › Destructive › smoke-test
    [TEST]     Expected image to match or be a close match to snapshot but was 2.31% different
    [TEST] npm run test-storybook exited with code 1
    Error: The operation was canceled.
    The job running on runner GitHub Actions 7 has exceeded the maximum execution time of 360 minutes.
