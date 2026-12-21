'use strict';

// In-memory token store with the same interface as the Postgres one.
function memoryTokens(byUser) {
  const rows = new Map(Object.entries(byUser).map(([u, t]) => [u, [...t]]));
  return {
    async forUser(userId) { return [...(rows.get(String(userId)) || [])]; },
    async remove(token) {
      for (const [u, list] of rows) rows.set(u, list.filter((t) => t !== token));
    },
    all() { return [...rows.values()].flat(); },
  };
}

module.exports = { memoryTokens };
