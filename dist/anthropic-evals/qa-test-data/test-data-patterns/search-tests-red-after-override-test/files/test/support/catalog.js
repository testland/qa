'use strict';

const { loadCatalog } = require('../../src/catalog');

let cached;

// Loaded once per test process; every test in the file shares it.
function sharedCatalog() {
  if (!cached) cached = loadCatalog();
  return cached;
}

module.exports = { sharedCatalog };
