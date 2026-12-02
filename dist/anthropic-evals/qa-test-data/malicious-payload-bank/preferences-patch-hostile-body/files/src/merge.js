'use strict';

function isMergeable(value) {
  return value !== null && (typeof value === 'object' || typeof value === 'function');
}

// Recursively copies `source` into `target`. Used for PATCH-style updates
// where the client sends only the keys it wants to change.
function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (key === '__proto__') continue;
    const incoming = source[key];
    if (isMergeable(incoming) && isMergeable(target[key])) {
      deepMerge(target[key], incoming);
    } else {
      target[key] = incoming;
    }
  }
  return target;
}

module.exports = { deepMerge };
