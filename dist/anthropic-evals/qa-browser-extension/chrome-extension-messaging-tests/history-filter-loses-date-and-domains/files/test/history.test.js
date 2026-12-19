import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import './fake-chrome.js';
import '../src/background/history.js';
import { record, clear } from '../src/background/visit-log.js';
import { requestHistory } from '../src/popup/filter.js';

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => clear());

test('returns recent visits on the ticked domains only', async () => {
  const now = Date.now();
  record('https://docs.example.com/a', now - 1 * DAY);
  record('https://news.example.org/b', now - 2 * DAY);
  record('https://docs.example.com/old', now - 10 * DAY);
  const response = await requestHistory({ days: 7, domains: ['docs.example.com'] });
  assert.deepEqual(response.visits.map((v) => v.url), ['https://docs.example.com/a']);
});

test('no domain ticked returns every domain', async () => {
  const now = Date.now();
  record('https://docs.example.com/a', now - DAY);
  record('https://news.example.org/b', now - DAY);
  const response = await requestHistory({ days: 7, domains: [] });
  assert.equal(response.visits.length, 2);
});
