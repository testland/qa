'use strict';

const { deepMerge } = require('./merge');

const DEFAULTS = {
  theme: 'light',
  locale: 'en-US',
  notifications: { email: true, push: false, digest: 'weekly' },
  layout: { density: 'comfortable', sidebar: 'expanded' },
};

// Handler body for PATCH /me/preferences. `rawBody` is the request body
// exactly as it arrived on the wire.
function applyPreferencesPatch(stored, rawBody) {
  let patch;
  try {
    patch = JSON.parse(rawBody);
  } catch {
    return { ok: false, code: 'INVALID_JSON' };
  }
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, code: 'NOT_AN_OBJECT' };
  }
  const next = deepMerge(structuredClone(stored ?? DEFAULTS), patch);
  return { ok: true, code: null, preferences: next };
}

module.exports = { applyPreferencesPatch, DEFAULTS };
