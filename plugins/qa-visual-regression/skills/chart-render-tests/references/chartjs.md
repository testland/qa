# Chart.js (Canvas) snapshot tests

Chart.js reference for `chart-render-tests`: render via headless
Chromium / jsdom + canvas mock, capture canvas pixels via
`canvas.toDataURL()` + image-diff, disable animations
(`options.animation = false`) for stable snapshots, test tooltip +
legend interactions.

Per the [Chart.js docs], Chart.js renders to `<canvas>`, testable via
`canvas.toDataURL()` snapshot diff.

## When to use

- Dashboards or analytics products where chart accuracy is product
  surface.
- Library upgrade gate (run before a Chart.js major-version bump,
  which can change default styles).
- Custom theme integration - verify the brand styling renders
  correctly.

## Step 1 - Disable animations for stable snapshots

Per the [Chart.js docs], the basic config object accepts `options`:

```js
new Chart(ctx, {
  type: 'bar',
  data: {...},
  options: {
    animation: false,    // disable for snapshots
    responsive: false,   // fix the canvas dimensions
    plugins: {
      legend: { display: true },
    },
    scales: { y: { beginAtZero: true } },
  },
});
```

Without `animation: false`, snapshots capture mid-animation frames
randomly.

## Step 2 - Playwright canvas snapshot

```ts
import { test, expect } from '@playwright/test';

test('revenue bar chart matches snapshot', async ({ page }) => {
  await page.goto('https://localhost:3000/dashboard');

  // Wait for chart to render (no animation, just initial draw)
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas#revenue-chart');
    return canvas && canvas.toDataURL().length > 1000;
  });

  const canvas = page.locator('canvas#revenue-chart');
  await expect(canvas).toHaveScreenshot('revenue-chart.png', {
    maxDiffPixels: 50,
  });
});
```

`maxDiffPixels` allows for sub-pixel anti-aliasing variance across
runs.

For alternatives to the Playwright screenshot helper - a programmatic
`toDataURL()` diff, jsdom + canvas-mock unit tests, and non-visual
data-driven assertions - see
[chartjs-alternative-approaches.md](chartjs-alternative-approaches.md).

## Step 3 - Tooltip + legend interaction

Chart.js draws its default tooltip and legend on the canvas (the
[Chart.js tooltip docs] call it the "on-canvas tooltip"), so there is
no DOM node to select: hover the data point, then snapshot the canvas
or assert chart state through the instance (`Chart.getChart('revenue-chart')`
or one the app exposes to tests; `chart.isDatasetVisible(i)` after a
legend click, per the [Chart.js API docs]). The `.chartjs-tooltip` and
`.chartjs-legend-item` selectors below exist only when the app renders
an external HTML tooltip (`plugins.tooltip.external`) and an
[HTML legend] plugin with those class names.

```ts
test('tooltip shows data point value on hover', async ({ page }) => {
  await page.goto('https://localhost:3000/dashboard');
  await waitForChartReady(page);

  // Hover over a known data point coordinate
  await page.mouse.move(150, 200);
  await page.waitForSelector('.chartjs-tooltip', { state: 'visible' });

  const tooltipText = await page.locator('.chartjs-tooltip').textContent();
  expect(tooltipText).toContain('Q1: 10');
});

test('legend click toggles dataset visibility', async ({ page }) => {
  await page.goto('https://localhost:3000/dashboard');
  await waitForChartReady(page);

  await page.click('.chartjs-legend-item:has-text("Revenue")');

  // Re-snapshot; revenue dataset should be hidden
  await expect(page.locator('canvas#revenue-chart')).toHaveScreenshot(
    'revenue-chart-revenue-hidden.png'
  );
});
```

## Step 4 - Multi-DPI handling

Pin device pixel ratio so CI and dev machines produce identical
snapshots:

```ts
// playwright.config.ts
use: {
  deviceScaleFactor: 1,  // pin to 1× for snapshot stability
}
```

## Anti-patterns

| Anti-pattern | Why it fails | Fix |
|---|---|---|
| Skip `animation: false` | Snapshots flaky | Step 1 mandatory |
| Snapshot whole page | Layout shifts unrelated to chart break tests | Snapshot the canvas locator only (Step 2) |
| `maxDiffPixels: 0` | Anti-aliasing flake | Allow ~50 pixels (Step 2) |
| Test only static data | Dynamic data behavior untested | Snapshot per scenario (filter, range) |
| Skip DPR pinning | CI machines vs dev machines render differently | Step 4 |

## Limitations

- Canvas snapshots can't catch SVG-only regressions (Chart.js is
  canvas-only); for SVG charts see [d3.md](d3.md).
- Chart.js plugins (annotation, datalabels) may have separate
  init paths; verify they render before snapshotting.
- The default tooltip is drawn on the canvas only while the pointer
  hovers, so a static canvas snapshot misses it - test interactions
  separately (Step 3).

## References

- [Chart.js docs] - install, basic config, options
- [Chart.js tooltip docs] - on-canvas tooltip, `external` HTML tooltip;
  [HTML legend] sample - HTML legend "in lieu of the default on-canvas
  legend"; [Chart.js API docs] - `getChart`, `isDatasetVisible`
  (accessed 2026-12-19)
- [d3.md](d3.md) - sister reference for SVG-based charts
- [vega.md](vega.md) - sister reference for declarative-spec
  validation
- node-canvas - github.com/Automattic/node-canvas (Node-native
  Canvas implementation for unit tests)

[Chart.js docs]: https://www.chartjs.org/docs/latest/getting-started/
[Chart.js tooltip docs]: https://www.chartjs.org/docs/latest/configuration/tooltip.html
[Chart.js API docs]: https://www.chartjs.org/docs/latest/developers/api.html
[HTML legend]: https://www.chartjs.org/docs/latest/samples/legend/html.html
