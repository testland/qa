# Hebrew beta: layout bugs on every new screen, and the RTL stylesheet keeps growing

## Problem Description

The Hebrew beta is live for 200 customers. Each sprint the testers find more
places where the layout is still the English one (`docs/hebrew-beta.md`), and
each fix so far has been another block in `src/styles/rtl.css`. Arabic is next
quarter and the team expects to ship around ten new screens before then; nobody
wants every one of them to need its own RTL fixes.

Language switching is done in `src/i18n.js`. The storefront has no build step
for CSS: `app.css` and `rtl.css` are both linked from `src/index.html`. There are
no RTL checks in CI yet; the Playwright config is in `playwright.config.ts` and we
pass `?lang=he` to switch language.

## Output Specification

- Fix the beta findings and change the CSS and `src/i18n.js` so that a new screen
  written the way `app.css` is written works in Hebrew and Arabic with no
  RTL-specific CSS.
- Add `e2e/rtl.spec.ts` with checks that would have caught these findings.
- Write `docs/rtl-approach.md` (half a page) for the team: what to do and not do in
  CSS from now on.

## Input Files

Extract the following files before beginning.

=============== FILE: src/index.html ===============
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/styles/app.css" />
    <link rel="stylesheet" href="/styles/rtl.css" />
    <script src="/i18n.js" defer></script>
  </head>
  <body>
    <div class="layout">
      <nav class="sidebar">…</nav>
      <main>
        <div class="search"><svg class="search-icon" aria-hidden="true">…</svg><input type="search" /></div>
        <article class="card"><span class="badge">New</span><h2>…</h2><p class="price">…</p></article>
        <form class="checkout"><div class="form-row"><label for="name">…</label><input id="name" /></div></form>
      </main>
    </div>
    <div class="toast" role="status"></div>
  </body>
</html>

=============== FILE: src/i18n.js ===============
const RTL = new Set(['he', 'ar']);

function setLocale(lang) {
  document.documentElement.lang = lang;
  document.body.classList.toggle('rtl', RTL.has(lang));
}

setLocale(new URLSearchParams(location.search).get('lang') || 'en');

=============== FILE: src/styles/app.css ===============
.layout { display: flex; }
.sidebar {
  width: 240px;
  margin-right: 24px;
  padding-left: 16px;
  border-right: 1px solid #d0d4da;
  text-align: left;
}
.search { position: relative; }
.search-icon { position: absolute; top: 50%; left: 10px; transform: translateY(-50%); }
.search input { padding-left: 36px; }
.card { position: relative; padding: 16px 12px 16px 28px; }
.card .badge { position: absolute; top: 8px; left: 8px; }
.card .price { text-align: right; margin-left: auto; }
.form-row label { float: left; width: 120px; margin-right: 12px; text-align: right; }
.toast { position: fixed; bottom: 16px; right: 16px; }

=============== FILE: src/styles/rtl.css ===============
.rtl { direction: rtl; }
.rtl .sidebar {
  margin-right: 0;
  margin-left: 24px;
  padding-left: 0;
  padding-right: 16px;
  border-right: 0;
  border-left: 1px solid #d0d4da;
  text-align: right;
}
.rtl .search-icon { left: auto; right: 10px; }
.rtl .search input { padding-left: 8px; padding-right: 36px; }
.rtl .card .badge { left: auto; right: 8px; }

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:4173' },
  projects: [{ name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } }],
});

=============== FILE: docs/hebrew-beta.md ===============
# Hebrew beta - open findings

1. Product card: the price is pushed against the right edge, the side the
   title starts from, and the card's title runs under the "New" badge.
2. Checkout: field labels sit to the left of their inputs and are right-aligned
   against them.
3. The status toast covers the floating help button (bottom-left in English,
   bottom-right in Hebrew).
4. During the CDN incident on 12 November, when the stylesheets failed to load,
   the Hebrew pages came up left-to-right: text left-aligned, punctuation and
   prices on the wrong side of sentences. Unstyled English pages were readable.
