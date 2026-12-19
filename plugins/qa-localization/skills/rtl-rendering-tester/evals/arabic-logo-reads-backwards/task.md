# Arabic beta: our logo reads backwards and the RTL check is green

## Problem Description

Two findings from the Arabic beta, in `docs/arabic-beta.md`: the logo in the
header is mirrored, and the help button shows a backwards question mark. Both
have been live for three weeks. Our RTL check, `e2e/rtl.spec.ts`, has been green
the whole time.

Icons are inline SVGs with an `icon` class plus an `icon-<name>` class; the full
set in use is in `src/partials/`. Design adds one or two new icons most sprints,
and Hebrew launches after Arabic.

Below 768px the header collapses into a drawer with its own back arrow. We pass
`?lang=ar` or `?lang=he` to switch language; `dir` is already set correctly on
`<html>`.

## Output Specification

- Fix `src/styles/icons.css` so icons behave correctly in right-to-left languages,
  for today's icons and for the ones design adds next.
- Rewrite `e2e/rtl.spec.ts` (and change `playwright.config.ts` if you need to) so
  that the RTL check would have caught these findings and catches the next thing
  of this kind.

## Input Files

Extract the following files before beginning.

=============== FILE: src/styles/icons.css ===============
.icon { width: 24px; height: 24px; fill: currentColor; }
.icon-logo { width: 96px; }

/* RTL: mirror icons so they point the right way */
[dir="rtl"] .icon { transform: scaleX(-1); }

=============== FILE: src/partials/header.html ===============
<header class="site-header">
  <a class="back" href="javascript:history.back()" aria-label="Back">
    <svg class="icon icon-arrow-back" aria-hidden="true"><use href="#arrow-back" /></svg>
  </a>
  <a class="brand" href="/" aria-label="Souq home">
    <svg class="icon icon-logo" aria-hidden="true"><use href="#logo-wordmark" /></svg>
  </a>
  <button class="lang" aria-label="Language">
    <svg class="icon icon-translate" aria-hidden="true"><use href="#translate" /></svg>
  </button>
  <button class="help" aria-label="Help">
    <svg class="icon icon-help" aria-hidden="true"><use href="#help-question-mark" /></svg>
  </button>
</header>

=============== FILE: src/partials/drawer.html ===============
<nav class="drawer" aria-label="Menu">
  <button class="drawer-back" aria-label="Back">
    <svg class="icon icon-arrow-back" aria-hidden="true"><use href="#arrow-back" /></svg>
  </button>
  <button class="drawer-close" aria-label="Close">
    <svg class="icon icon-close" aria-hidden="true"><use href="#close-x" /></svg>
  </button>
</nav>

=============== FILE: src/partials/pager.html ===============
<nav class="pager" aria-label="Pages">
  <a rel="prev" href="?page=1"><svg class="icon icon-chevron-prev" aria-hidden="true"><use href="#chevron-prev" /></svg></a>
  <a rel="next" href="?page=3"><svg class="icon icon-chevron-next" aria-hidden="true"><use href="#chevron-next" /></svg></a>
</nav>
<a class="continue" href="/checkout/payment">
  <svg class="icon icon-arrow-forward" aria-hidden="true"><use href="#arrow-forward" /></svg>
</a>

=============== FILE: src/partials/icon-sprite.md ===============
# Icon sprite contents

| Symbol id            | What it shows                                   |
|----------------------|-------------------------------------------------|
| arrow-back           | Arrow pointing to the reading start             |
| arrow-forward        | Arrow pointing to the reading end               |
| chevron-prev         | Chevron toward the previous page                |
| chevron-next         | Chevron toward the next page                    |
| logo-wordmark        | "Souq" wordmark in Latin letters                |
| translate            | Latin "A" next to the character 文              |
| help-question-mark   | "?" in a circle                                 |
| close-x              | X                                               |

=============== FILE: e2e/rtl.spec.ts ===============
import { test, expect } from '@playwright/test';

test('icons mirror in Arabic', async ({ page }) => {
  await page.goto('/?lang=ar');
  for (const icon of await page.locator('.icon').all()) {
    const transform = await icon.evaluate((el) => getComputedStyle(el).transform);
    expect(transform).toContain('-1');
  }
});

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:4173' },
  projects: [{ name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: docs/arabic-beta.md ===============
# Arabic beta - findings (week 3)

1. Header: the "Souq" logo reads backwards.
2. Header: the help button shows a backwards question mark.

Both live since the beta started. `e2e/rtl.spec.ts` green on every run.
