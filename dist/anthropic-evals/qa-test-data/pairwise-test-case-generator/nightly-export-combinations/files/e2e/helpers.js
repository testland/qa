'use strict';

// Thin client for the staging exporter. Each call starts a real export job
// and waits for it; a job takes roughly 35 seconds end to end.
async function runExport(params) {
  const base = process.env.STAGING_URL;
  const res = await fetch(`${base}/exports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.STAGING_TOKEN}` },
    body: JSON.stringify(params),
  });
  return { status: res.status, body: Buffer.from(await res.arrayBuffer()) };
}

// Decodes the file and compares its rows with the reference query for the
// same range and timezone. Throws with a diff on mismatch.
async function assertExportMatches(params, file) {
  const { verify } = require('./verify');
  await verify(params, file);
}

module.exports = { runExport, assertExportMatches };
