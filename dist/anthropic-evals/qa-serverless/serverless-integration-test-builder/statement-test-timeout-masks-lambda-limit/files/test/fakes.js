'use strict';

const RENDER_P50_MS = 1200; // render service, measured 2026-11
const STORE_P50_MS = 150; // S3 put, measured 2026-11

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const fakes = {
  async renderPage(accountId, section) {
    await sleep(RENDER_P50_MS);
    return Buffer.from(`${accountId}:${section}`);
  },
  async store(accountId, pages) {
    await sleep(STORE_P50_MS);
    return { key: `statements/${accountId}.pdf`, pages: pages.length };
  },
};

module.exports = { fakes, RENDER_P50_MS, STORE_P50_MS };
