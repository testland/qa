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
