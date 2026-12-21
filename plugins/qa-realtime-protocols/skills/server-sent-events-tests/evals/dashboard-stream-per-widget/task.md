# Ops dashboard freezes in the office since the two new widgets went in

## Problem Description

Since the Payments and Refunds widgets shipped, the ops dashboard misbehaves
for people in the office: "Acknowledge alert" sometimes does nothing, and the
page's own 30-second data refresh sometimes never completes (the request sits
as pending in dev tools). Nobody can reproduce it on staging, which is served
through the CDN. The office reaches the app through the on-prem reverse proxy,
which speaks HTTP/1.1 to browsers; replacing it is not on this quarter's plan.
Ops already raised the proxy's upstream connection limit to 512; no change.

Each widget follows its own live feed (`public/dashboard.js`,
`src/stream-server.js`). Four more widgets are planned for Q1.

## Output Specification

- Fix the dashboard for the office setup without changing the proxy, keeping
  every widget's live updates correct, with room for the planned widgets.
- Change `public/dashboard.js` and `src/stream-server.js`, and update
  `test/dashboard.test.js` and `test/stream-server.test.js` so they would have
  caught this and will catch the obvious ways the fix could break.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "ops-dashboard",
  "version": "5.0.3",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test" }
}

=============== FILE: public/widgets.js ===============
export const WIDGETS = [
  'orders', 'payments', 'refunds', 'inventory',
  'alerts', 'deploys', 'queue-depth', 'errors',
];

=============== FILE: public/dashboard.js ===============
// One live feed per widget. `render(topic, payload)` updates that widget.
export function mountWidgets(topics, render, { EventSourceImpl = globalThis.EventSource } = {}) {
  return topics.map((topic) => {
    const es = new EventSourceImpl(`/api/stream/${topic}`);
    es.onmessage = (e) => render(topic, JSON.parse(e.data));
    return es;
  });
}

=============== FILE: src/stream-server.js ===============
import http from 'node:http';

// bus: an EventEmitter that emits (topic, payload) on 'update'.
export function createStreamServer(bus) {
  return http.createServer((req, res) => {
    const topic = /^\/api\/stream\/([\w-]+)$/.exec(req.url)?.[1];
    if (!topic) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    res.write(': connected\n\n');
    const onUpdate = (t, payload) => {
      if (t === topic) res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };
    bus.on('update', onUpdate);
    req.on('close', () => bus.off('update', onUpdate));
  });
}

=============== FILE: test/fake-event-source.js ===============
export class FakeEventSource {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.onmessage = null;
    FakeEventSource.instances.push(this);
  }
  emit(data) {
    this.onmessage?.({ data: JSON.stringify(data) });
  }
  close() {}
}

=============== FILE: test/dashboard.test.js ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import { mountWidgets } from '../public/dashboard.js';
import { FakeEventSource } from './fake-event-source.js';

test('each widget renders updates from its feed', () => {
  FakeEventSource.instances = [];
  const rendered = [];
  mountWidgets(['orders', 'alerts'], (topic, p) => rendered.push([topic, p]), {
    EventSourceImpl: FakeEventSource,
  });
  FakeEventSource.instances[0].emit({ count: 3 });
  FakeEventSource.instances[1].emit({ open: 1 });
  assert.deepEqual(rendered, [['orders', { count: 3 }], ['alerts', { open: 1 }]]);
});

=============== FILE: test/stream-server.test.js ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { createStreamServer } from '../src/stream-server.js';

test('streams updates for the requested topic only', async (t) => {
  const bus = new EventEmitter();
  const server = createStreamServer(bus);
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());

  const body = await new Promise((resolve) => {
    http.get({ port: server.address().port, path: '/api/stream/orders' }, (res) => {
      let text = '';
      let sent = false;
      res.setEncoding('utf8');
      res.on('data', (c) => {
        text += c;
        if (!sent && text.startsWith(': connected')) {
          sent = true;
          bus.emit('update', 'alerts', { open: 1 });
          bus.emit('update', 'orders', { count: 3 });
        }
        if (text.includes('count')) { res.destroy(); resolve(text); }
      });
    });
  });

  assert.equal(body, ': connected\n\ndata: {"count":3}\n\n');
});
