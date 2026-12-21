'use strict';

const { userTag } = require('./profile-page');

async function purgeUser(userId, { fetchImpl = fetch, zoneId, token }) {
  const res = await fetchImpl(
    `https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tags: [userTag(userId)] }),
    },
  );
  const json = await res.json();
  if (!json.success) throw new Error(`purge failed: ${JSON.stringify(json.errors)}`);
  return json.result;
}

module.exports = { purgeUser };
