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
