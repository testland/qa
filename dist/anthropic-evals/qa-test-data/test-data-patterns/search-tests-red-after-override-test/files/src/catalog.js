'use strict';

const fs = require('node:fs');
const path = require('node:path');

// In CI CATALOG_PATH points at the nightly catalog export (about 40 MB);
// parsing and indexing it takes roughly 4 s, so the suite loads it once.
function loadCatalog(file = process.env.CATALOG_PATH || path.join(__dirname, '..', 'data', 'catalog.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

module.exports = { loadCatalog };
