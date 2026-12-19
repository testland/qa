# Revenue report screenshot check fails four runs out of six

## Problem Description

The revenue report page has one visual check, `tests/revenue.spec.ts`. It is
meant to catch a wrong bar on the monthly revenue chart (Chart.js, bundled into
the app). It fails most CI runs, people re-run it until it goes green, and last
week it went green on a branch where the March figure was wrong.

`docs/visual-failures.md` is what the last six runs reported. One teammate's
position, from the PR thread:

> Animations are already disabled in the Playwright config, so it isn't motion.
> The diffs are tiny anti-aliasing noise. Set `maxDiffPixelRatio: 0.02` and
> move on.

Numbers you need: the chart is drawn at 1240x420 CSS px. At the 1280x800
viewport each bar is about 38 px wide, and a month that is wrong by 2% of the
y-range moves its bar top by roughly 7 px. That is the smallest error this
check has to catch.

Real users must keep the chart's entrance animation.

## Output Specification

- Change `tests/revenue.spec.ts`, `playwright.config.ts` and, if needed,
  `src/charts/revenueChart.js` so that the check is stable on CI and still fails
  when a single month's bar is wrong by the amount above.
- Write `docs/revenue-check.md`: for each failing run in
  `docs/visual-failures.md`, what caused it and which change removes it, plus
  your answer to the teammate's proposal.
- Do not change `tests/fixtures/revenue-12m.json`.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  retries: 0,
  reporter: [['html', { open: 'never' }], ['list']],
  expect: {
    toHaveScreenshot: {
      // Freezes animations so every screenshot is deterministic.
      animations: 'disabled',
      maxDiffPixels: 0,
    },
  },
  webServer: {
    command: 'npm run preview -- --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://127.0.0.1:4173',
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
});

=============== FILE: tests/revenue.spec.ts ===============
import { test, expect } from '@playwright/test';

test('revenue report renders', async ({ page }) => {
  await page.route('**/api/revenue*', (route) =>
    route.fulfill({ path: 'tests/fixtures/revenue-12m.json' }),
  );
  await page.goto('/reports/revenue');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveScreenshot('revenue-report.png');
});

=============== FILE: src/charts/revenueChart.js ===============
import {
  Chart, BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip,
} from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

export function renderRevenueChart(canvas, rows) {
  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels: rows.map((r) => r.month),
      datasets: [
        { label: 'Revenue', data: rows.map((r) => r.revenue), backgroundColor: '#3b82f6' },
        { label: 'Refunds', data: rows.map((r) => r.refunds), backgroundColor: '#f97316' },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } },
      scales: { y: { beginAtZero: true } },
    },
  });
}

=============== FILE: src/pages/revenue.js ===============
import { renderRevenueChart } from '../charts/revenueChart.js';
import { pollNotifications } from '../notifications.js';

document.querySelector('#last-refreshed').textContent =
  `Last refreshed ${new Date().toLocaleTimeString()}`;
pollNotifications(document.querySelector('.notifications .badge'));

fetch('/api/revenue?range=12m')
  .then((res) => res.json())
  .then((rows) => {
    window.__revenueChart = renderRevenueChart(document.querySelector('#revenue-chart'), rows);
  });

=============== FILE: src/pages/revenue.html ===============
<main class="report">
  <header class="report-header">
    <h1>Revenue</h1>
    <span id="last-refreshed"></span>
    <button class="notifications" aria-label="Notifications"><span class="badge"></span></button>
  </header>
  <section class="chart-card">
    <div class="chart-box" style="position: relative; width: 1240px; height: 420px;">
      <canvas id="revenue-chart" aria-label="Monthly revenue and refunds"></canvas>
    </div>
  </section>
  <section class="table-card" id="revenue-table"></section>
</main>
<script type="module" src="./revenue.js"></script>

=============== FILE: tests/fixtures/revenue-12m.json ===============
[
  { "month": "Jan", "revenue": 182000, "refunds": 9100 },
  { "month": "Feb", "revenue": 171500, "refunds": 8800 },
  { "month": "Mar", "revenue": 199200, "refunds": 10400 },
  { "month": "Apr", "revenue": 204800, "refunds": 9900 },
  { "month": "May", "revenue": 211300, "refunds": 11200 },
  { "month": "Jun", "revenue": 198700, "refunds": 10100 },
  { "month": "Jul", "revenue": 187400, "refunds": 9600 },
  { "month": "Aug", "revenue": 192900, "refunds": 9700 },
  { "month": "Sep", "revenue": 215600, "refunds": 12300 },
  { "month": "Oct", "revenue": 224100, "refunds": 11800 },
  { "month": "Nov", "revenue": 238900, "refunds": 13100 },
  { "month": "Dec", "revenue": 251200, "refunds": 14600 }
]

=============== FILE: docs/visual-failures.md ===============
# revenue-report.png - last six CI runs

| Run  | Result | Pixels differing | Where the diff image is red |
|------|--------|-----------------:|-----------------------------|
| 4411 | FAIL   | 1,912 | top edge of every bar, all 12 months; header, right side |
| 4413 | PASS   | 0     | - |
| 4420 | FAIL   | 214   | header, right side ("Last refreshed 09:14:52") |
| 4426 | FAIL   | 3,377 | every bar shorter than in the baseline; header, right side |
| 4431 | FAIL   | 41    | edges of y-axis tick labels and legend text |
| 4437 | FAIL   | 188   | notification badge (baseline shows 3, actual 5) |

Baseline was recorded on the same CI runner image. The fixture data has not
changed since the baseline was recorded.
