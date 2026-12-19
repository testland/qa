# Billing form help tips are unusable for a customer on screen magnification

## Problem Description

Support forwarded this from a customer who works at 400% screen magnification:

> The little (?) help tips on your billing form are impossible to use. By the
> time I get over to read one it has gone, and when one does stay up it sits on
> top of the box I am trying to type into.

The tips are wired up by `src/tooltip.js` and styled in `src/billing.css`; the
form markup is in `src/billing.html`. Separately, design asked whether the tip
colours are fine. Their words: "it's white text on our dark tooltip, that has to
pass, right?"

Please fix the tips so this customer can use them, and answer design's question
with numbers.

## Output Specification

- Change `src/tooltip.js` (keep the `attachTooltip(trigger, tip, options)` entry
  point; you may add options) and `src/billing.css` if the colours need to change.
- Add tests for the new behaviour to `test/tooltip.test.js`, using the fakes in
  `support/fake-dom.js`. `npm test` must pass. No new dependencies.
- Write `docs/help-tips.md`: what was wrong, what you changed, and the answer for
  design with the ratios you measured.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "billing-ui",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/tooltip.js ===============
'use strict';

// Help tooltips on the billing form. `trigger` is the (?) button, `tip` is the
// tooltip element rendered right after it.
const AUTO_HIDE_MS = 4000;

function attachTooltip(trigger, tip, { autoHideMs = AUTO_HIDE_MS } = {}) {
  let timer = null;

  trigger.setAttribute('aria-describedby', tip.id);
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;

  function show() {
    tip.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(hide, autoHideMs);
  }

  function hide() {
    clearTimeout(timer);
    tip.hidden = true;
  }

  trigger.addEventListener('mouseenter', show);
  trigger.addEventListener('mouseleave', hide);
  trigger.addEventListener('focus', show);
  trigger.addEventListener('blur', hide);

  return { show, hide };
}

module.exports = { attachTooltip, AUTO_HIDE_MS };

=============== FILE: src/billing.html ===============
<form class="billing">
  <div class="field">
    <label for="vat">VAT number</label>
    <input id="vat" name="vat" autocomplete="off">
    <button type="button" class="help" id="help-vat" aria-label="About VAT numbers">?</button>
    <div class="help-tip" id="help-vat-tip">Use your EU VAT number with its country prefix, for example DE123456789. Leave it blank if you are not VAT-registered.</div>
  </div>

  <section class="panel">
    <div class="field">
      <label for="po">Purchase order number</label>
      <input id="po" name="po">
      <button type="button" class="help" id="help-po" aria-label="About purchase order numbers">?</button>
      <div class="help-tip" id="help-po-tip">If your finance team needs a PO on every invoice, enter it here and we will print it on each one.</div>
    </div>
    <div class="field">
      <label for="invoice-email">Invoice email</label>
      <input id="invoice-email" name="invoice-email" type="email">
    </div>
  </section>
</form>

=============== FILE: src/billing.css ===============
body {
  background: #ffffff;
  color: #111827;
  font: 16px/24px Inter, system-ui, sans-serif;
}

.panel {
  background: #f3f4f6;
  padding: 16px;
  border-radius: 8px;
}

.field {
  position: relative;
  margin-bottom: 16px;
}

.help-tip {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 10;
  max-width: 280px;
  padding: 8px 10px;
  border-radius: 6px;
  background: rgba(17, 24, 39, 0.55);
  color: #ffffff;
  font-size: 13px;
  line-height: 18px;
}

=============== FILE: support/fake-dom.js ===============
'use strict';

// Minimal stand-ins for DOM elements: enough for event wiring and attributes.
class FakeElement extends EventTarget {
  constructor(id) {
    super();
    this.id = id;
    this.hidden = false;
    this.attributes = {};
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return name in this.attributes ? this.attributes[name] : null; }
}

// fire(el, 'keydown', { key: 'Escape' }) or fire(el, 'mouseleave', { relatedTarget: other })
function fire(target, type, props = {}) {
  const event = new Event(type);
  for (const [k, v] of Object.entries(props)) {
    Object.defineProperty(event, k, { value: v });
  }
  target.dispatchEvent(event);
  return event;
}

module.exports = { FakeElement, fire };

=============== FILE: test/tooltip.test.js ===============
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
