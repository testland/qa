# "Distinct customers per month" chart renders with no bars

## Problem Description

Our self-serve chart builder turns what the user picks in the UI into a
Vega-Lite spec (`src/specFromQuery.js`), which the app renders with vega-embed.
Ticket INSIGHTS-1187 (`docs/insights-1187.md`): a customer built "distinct
customers per month" and got axes with no bars.

What bothers me more than the bug is that CI was green on the release commit.
`ci/compile.check.mjs` builds a spec for every mark, aggregate and grain the UI
offers and checks that Vega-Lite compiles it: 60 of 60 passed. So our only
guard on the builder's output let a broken spec through, and I have no reason
to think this is the only one.

`vega-lite` 6.5 is in devDependencies and installed in CI (the `ci/` checks
run there with `npm run test:ci`); add dev dependencies if CI needs more. This
sandbox has no `node_modules` and no network, so you cannot run anything under
`ci/` here.

## Output Specification

- Fix INSIGHTS-1187 in `src/specFromQuery.js`.
- Rework the checks under `ci/` (add files there as needed) so that any spec
  the builder can emit for any combination the UI offers is rejected in CI if
  Vega-Lite would not accept it as written, with a failure message that says
  what is wrong.
- `npm test` must still pass here with no installed packages; keep
  `test/specFromQuery.test.js` runnable as it is and extend it if useful.
- Write `docs/builder-checks.md`: why the old check was green, and what each
  new check catches that the old one did not. List anything else in the
  builder you believe is wrong.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "insights-chart-builder",
  "version": "4.8.1",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"test/**/*.test.js\"",
    "test:ci": "node --test \"ci/**/*.mjs\""
  },
  "devDependencies": {
    "vega-embed": "^7.0.2",
    "vega-lite": "^6.5.0"
  }
}

=============== FILE: src/specFromQuery.js ===============
const AGGREGATES = {
  Sum: 'sum',
  Average: 'mean',
  Median: 'median',
  Count: 'count',
  'Distinct count': 'distinct-count',
};

const GRAINS = {
  Day: 'yearmonthdate',
  Week: 'yearweek',
  Month: 'yearmonth',
  Quarter: 'yearquarter',
};

// How series split by colour are laid out.
const DISPLAYS = {
  Stacked: 'zero',
  'Percent of total': 'normalized',
  Grouped: null,
};

export const OPTIONS = {
  marks: ['bar', 'line', 'area'],
  aggregates: Object.keys(AGGREGATES),
  grains: Object.keys(GRAINS),
  displays: Object.keys(DISPLAYS),
};

export function specFromQuery({ mark = 'bar', x, grain = 'Month', y, aggregate = 'Sum', color, display = 'Stacked', title, values }) {
  const spec = {
    $schema: 'https://vega.github.io/schema/vega-lite/v6.json',
    ...(title ? { title } : {}),
    data: { values },
    mark: { type: mark, tooltip: true },
    encoding: {
      x: { field: x, timeUnit: GRAINS[grain], type: 'ordinal', title: grain },
      y: aggregate === 'Count'
        ? { aggregate: 'count', type: 'quantitative', title: 'Count' }
        : { field: y, aggregate: AGGREGATES[aggregate], type: 'quantitative', title: `${aggregate} of ${y}` },
    },
  };
  if (color) {
    spec.encoding.color = { field: color, type: 'nominal' };
    if (DISPLAYS[display] === null) spec.encoding.xOffset = { field: color };
    else spec.encoding.y.stack = DISPLAYS[display];
  }
  return spec;
}

=============== FILE: test/specFromQuery.test.js ===============
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { specFromQuery } from '../src/specFromQuery.js';

const values = [{ order_date: '2026-10-02', region: 'EMEA', amount: 120, customer_id: 'c_1021' }];

test('bar chart by month', () => {
  const spec = specFromQuery({ mark: 'bar', x: 'order_date', y: 'amount', values });
  assert.equal(spec.mark.type, 'bar');
  assert.equal(spec.encoding.x.timeUnit, 'yearmonth');
});

test('title is passed through', () => {
  const spec = specFromQuery({ x: 'order_date', y: 'amount', title: 'Revenue', values });
  assert.equal(spec.title, 'Revenue');
});

=============== FILE: ci/compile.check.mjs ===============
// CI only: needs devDependencies. Run with `npm run test:ci`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as vl from 'vega-lite';
import { specFromQuery, OPTIONS } from '../src/specFromQuery.js';

const values = [{ order_date: '2026-10-02', region: 'EMEA', amount: 120, customer_id: 'c_1021' }];

for (const mark of OPTIONS.marks) {
  for (const aggregate of OPTIONS.aggregates) {
    for (const grain of OPTIONS.grains) {
      test(`${mark} / ${aggregate} / ${grain} compiles`, () => {
        const spec = specFromQuery({ mark, x: 'order_date', grain, y: 'amount', aggregate, color: 'region', values });
        assert.doesNotThrow(() => vl.compile(spec));
      });
    }
  }
}

=============== FILE: docs/insights-1187.md ===============
# INSIGHTS-1187 - chart shows axes but no bars

Built by the customer: Bar, X = order_date by Month, Y = customer_id,
aggregate "Distinct count", colour by region, display "Stacked".

Expected one bar per month showing the number of distinct customers.
Actual: month labels on the x axis, an empty plot area, no error shown.

Browser console on the report page:

    WARN Invalid aggregation operator "distinct-count".

Release commit CI: `npm run test:ci` 60 passed, 0 failed.
