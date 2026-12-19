'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { FakeElement, fire } = require('../support/fake-dom');
const { attachTooltip } = require('../src/tooltip');

function setup() {
  const trigger = new FakeElement('help-vat');
  const tip = new FakeElement('help-vat-tip');
  attachTooltip(trigger, tip);
  return { trigger, tip };
}

test('starts hidden and is described by the tooltip', () => {
  const { trigger, tip } = setup();
  assert.equal(tip.hidden, true);
  assert.equal(trigger.getAttribute('aria-describedby'), 'help-vat-tip');
});

test('shows on hover', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { trigger, tip } = setup();
  fire(trigger, 'mouseenter');
  assert.equal(tip.hidden, false);
});

test('shows on keyboard focus and hides on blur', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { trigger, tip } = setup();
  fire(trigger, 'focus');
  assert.equal(tip.hidden, false);
  fire(trigger, 'blur');
  assert.equal(tip.hidden, true);
});
