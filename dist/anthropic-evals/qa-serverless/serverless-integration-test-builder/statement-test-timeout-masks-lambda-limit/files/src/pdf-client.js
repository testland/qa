'use strict';

// Calls the internal PDF render service (one page per call).
async function renderPage(accountId, section) {
  const res = await fetch(`${process.env.RENDER_URL}/render`, {
    method: 'POST',
    body: JSON.stringify({ accountId, section }),
  });
  return Buffer.from(await res.arrayBuffer());
}

module.exports = { renderPage };
