# History filter does nothing in Chrome while every unit test passes

## Problem Description

Tabtrail's popup lets you filter the browsing history the service worker keeps:
"last N days" plus checkboxes for domains. In Chrome, picking any filter does
nothing and the service worker console shows:

```
Uncaught TypeError: msg.since.getTime is not a function
```

Someone tried a quick patch, `new Date(msg.since).getTime()`, and then the domain
checkboxes were ignored instead: every domain came back. We reverted it.

The unit tests have been green the whole time. They run the popup code and the
service-worker code together through `test/fake-chrome.js` under `node --test`.
The same source tree is also built and shipped for Firefox.

## Output Specification

- Fix the popup and service-worker code so the filter works in Chrome.
- Change the test setup so the existing tests would have failed on this bug, and
  add whatever tests you think pin it down.
- `npm test` must pass.
- In ANSWER.md, explain why the tests did not catch it.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "tabtrail",
  "version": "1.8.2",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/popup/filter.js ===============
const DAY_MS = 24 * 60 * 60 * 1000;

export async function requestHistory({ days, domains }) {
  const message = {
    type: 'history.query',
    since: new Date(Date.now() - days * DAY_MS),
    domains: new Set(domains),
  };
  return chrome.runtime.sendMessage(message);
}

=============== FILE: src/background/visit-log.js ===============
export const visits = [];

export function record(url, at) {
  visits.push({ url, at });
}

export function clear() {
  visits.length = 0;
}

=============== FILE: src/background/history.js ===============
import { visits } from './visit-log.js';

export function queryHistory(msg) {
  const since = msg.since.getTime();
  // No domain ticked means "all domains".
  const byDomain = msg.domains && msg.domains.size > 0;
  return visits
    .filter((v) => v.at >= since)
    .filter((v) => !byDomain || msg.domains.has(new URL(v.url).hostname))
    .map((v) => ({ url: v.url, at: v.at }));
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'history.query') return;
  sendResponse({ visits: queryHistory(msg) });
});

=============== FILE: test/fake-chrome.js ===============
// Stand-in for chrome.runtime so popup and service worker run in one process.
const listeners = [];

globalThis.chrome = {
  runtime: {
    onMessage: { addListener: (fn) => listeners.push(fn) },
    sendMessage(message) {
      return new Promise((resolve) => {
        let answered = false;
        const sendResponse = (response) => {
          answered = true;
          resolve(response);
        };
        for (const fn of listeners) fn(message, { id: 'tabtrail' }, sendResponse);
        if (!answered) resolve(undefined);
      });
    },
  },
};

=============== FILE: test/history.test.js ===============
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
