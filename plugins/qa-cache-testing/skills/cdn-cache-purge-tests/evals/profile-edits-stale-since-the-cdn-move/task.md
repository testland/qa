# Profile edits take up to an hour to appear since the CDN move, and every purge says success

## Problem Description

We moved the public site from Fastly to Cloudflare on 24 November. Since then,
when someone edits their profile, their public profile page keeps showing the
old name and bio for up to an hour. After an hour it fixes itself.

The purge path looks fine from where I sit: every purge call in the logs comes
back `success: true`, the request body has the right tag, and the whole test
suite is green. I have not found anything in the Cloudflare dashboard either.
The migration notes are in `docs/cdn-migration.md`.

Find out why edits are not reaching the edge, fix it, and add tests that would
have failed on the code as it shipped on 24 November. I would also like
something I can run against staging that tells me an edit really reaches the
edge, because "the API said success" is clearly not enough.

## Output Specification

- Fix the cause in `src/`.
- Add tests under `test/` that fail against the current `src/` and pass after
  your fix. `npm test` (`node --test`) must pass; keep the existing tests.
- Add `scripts/staging-edit-check.js` (plain Node 22, no dependencies) that,
  given a staging user id and admin token in env vars, proves an edit reaches
  the Cloudflare edge. It will not run in your environment; it only has to be
  correct.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "profiles-web",
  "version": "3.4.0",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/cache-headers.js ===============
'use strict';

// Public pages: short browser TTL, long edge TTL, purged by tag on write.
// (Was Surrogate-Key on Fastly; Cache-Tag is the Cloudflare equivalent.)
function publicCacheHeaders(tags) {
  return {
    'Cache-Control': 'public, max-age=60, s-maxage=3600',
    'Cache-Tag': tags.join(' '),
  };
}

module.exports = { publicCacheHeaders };

=============== FILE: src/profile-page.js ===============
'use strict';

const { publicCacheHeaders } = require('./cache-headers');

function userTag(userId) {
  return `user-${userId}`;
}

function renderProfile(user) {
  return {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      ...publicCacheHeaders([userTag(user.id), 'profile-page']),
    },
    body: `<h1>${user.name}</h1><p>${user.bio}</p>`,
  };
}

module.exports = { renderProfile, userTag };

=============== FILE: src/purge.js ===============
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

=============== FILE: test/cache-headers.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderProfile } = require('../src/profile-page');

test('profile page is cacheable at the edge and tagged with the user', () => {
  const page = renderProfile({ id: 42, name: 'Ada', bio: 'hello' });
  assert.equal(page.headers['Cache-Control'], 'public, max-age=60, s-maxage=3600');
  assert.ok(page.headers['Cache-Tag'].includes('user-42'));
});

=============== FILE: test/purge.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { purgeUser } = require('../src/purge');

test('purges the user tag on the zone', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { json: async () => ({ success: true, errors: [], result: { id: 'abc' } }) };
  };
  await purgeUser(42, { fetchImpl, zoneId: 'z1', token: 't' });
  assert.equal(calls[0].url, 'https://api.cloudflare.com/client/v4/zones/z1/purge_cache');
  assert.deepEqual(JSON.parse(calls[0].init.body), { tags: ['user-42'] });
});

=============== FILE: docs/cdn-migration.md ===============
# Fastly -> Cloudflare (cut over 2026-11-24)

- DNS for www.profiles.example moved to the Cloudflare zone; staging is
  staging.profiles.example on the same account.
- `Surrogate-Key` renamed to `Cache-Tag` in `src/cache-headers.js`.
- Purge switched from `POST /service/{id}/purge/{key}` to the Cloudflare
  purge_cache endpoint with `{"tags": [...]}`.
- `Surrogate-Control` dropped; edge TTL now comes from `s-maxage`.
- Staging admin API: `PATCH https://staging.profiles.example/admin/users/:id`
  with `X-Admin-Token`, body `{"bio": "..."}`. Public page:
  `https://staging.profiles.example/u/:id`.
