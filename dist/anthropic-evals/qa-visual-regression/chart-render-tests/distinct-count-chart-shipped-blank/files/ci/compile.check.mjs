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
