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
