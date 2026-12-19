'use strict';

const fs = require('node:fs');
const path = require('node:path');

function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) ? merge(a[k] || {}, v) : v;
  }
  return out;
}

function loadConfig(env = process.env.NODE_ENV || 'development') {
  const read = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', `${n}.json`), 'utf8'));
  return merge(read('default'), read(env));
}

module.exports = { loadConfig };
