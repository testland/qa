'use strict';

async function store(accountId, pages) {
  // S3 upload in production; see infra/README.
  return { key: `statements/${accountId}.pdf`, pages: pages.length };
}

module.exports = { store };
