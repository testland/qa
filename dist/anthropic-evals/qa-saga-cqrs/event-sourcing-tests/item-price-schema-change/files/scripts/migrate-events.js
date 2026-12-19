'use strict';

// One-off: bring every ItemAdded in the log up to schemaVersion 2 so that
// src/order.js only has to understand one shape. Sunday maintenance window.
// Usage: node scripts/migrate-events.js data/events.jsonl
const fs = require('node:fs');

const file = process.argv[2] || 'data/events.jsonl';
const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);

const out = lines.map((line) => {
  const e = JSON.parse(line);
  if (e.type === 'ItemAdded' && !e.schemaVersion) {
    // TODO: map qty / priceCents onto the v2 fields
  }
  return JSON.stringify(e);
});

fs.writeFileSync(file, out.join('\n') + '\n');
