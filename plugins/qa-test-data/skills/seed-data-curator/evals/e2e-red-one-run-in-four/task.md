# E2E fails about one run in four with "no seeded user with ..."

## Problem Description

Our E2E job has been flaky for weeks. Roughly one run in four goes red, and
re-running the same commit usually turns it green, so people have started
clicking re-run without reading the failure. `ci-failures.txt` has the
failures from the last twenty runs on main.

CI runs `npm run seed` (which writes `seed/users.json`) before every E2E job,
and the specs pick the user they log in as through `userWith(...)` in
`e2e/helpers/users.js`. `e2e/SPECS.md` lists what each current spec asks for.
More specs are coming next sprint and they will need other role, tier and
status combinations.

Please make the E2E data stop causing red runs.

## Output Specification

1. Change `scripts/seed.js` (and `e2e/helpers/users.js` if you need to) so
   that every run of the E2E job gets the users the specs ask for.
2. Update `test/seed.test.js` so it checks what the specs depend on.
3. In your answer, explain what caused each kind of failure in
   `ci-failures.txt`, and how a spec author should pick a user from now on.
4. `npm test` passes.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "fieldnotes-web",
  "version": "0.19.3",
  "private": true,
  "scripts": {
    "seed": "node scripts/seed.js",
    "test": "node --test"
  }
}

=============== FILE: scripts/seed.js ===============
'use strict';

// Writes seed/users.json. CI runs `npm run seed` before every E2E job and the
// loader inserts the file into a fresh database (users.email is UNIQUE).
const fs = require('node:fs');
const path = require('node:path');

const ROLES = ['admin', 'manager', 'member', 'read_only'];
const TIERS = ['free', 'starter', 'pro', 'enterprise'];
const STATUSES = ['active', 'active', 'active', 'suspended'];
const FIRST = ['amy', 'ben', 'cara', 'dan', 'eve', 'finn'];
const LAST = ['ito', 'kaur', 'lopez', 'meyer', 'nolan'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function buildUsers(count = 60) {
  const users = [];
  for (let i = 0; i < count; i++) {
    const first = pick(FIRST);
    const last = pick(LAST);
    users.push({
      id: i + 1,
      email: `${first}.${last}${Math.floor(Math.random() * 1000)}@example.com`,
      name: `${first[0].toUpperCase()}${first.slice(1)} ${last[0].toUpperCase()}${last.slice(1)}`,
      role: pick(ROLES),
      tier: pick(TIERS),
      status: pick(STATUSES),
    });
  }
  return users;
}

if (require.main === module) {
  const users = buildUsers();
  const dir = path.join(__dirname, '..', 'seed');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'users.json'), JSON.stringify(users, null, 2));
  console.log(`wrote ${users.length} users`);
}

module.exports = { buildUsers };

=============== FILE: e2e/helpers/users.js ===============
'use strict';

const users = require('../../seed/users.json');

// Specs call e.g. userWith({ role: 'read_only', tier: 'pro' }) and log in as
// the first match.
function userWith(criteria) {
  const match = users.find((u) =>
    Object.entries({ status: 'active', ...criteria }).every(([k, v]) => u[k] === v),
  );
  if (!match) {
    const want = Object.entries(criteria).map(([k, v]) => `${k}=${v}`).join(' ');
    throw new Error(`no seeded user with ${want}`);
  }
  return match;
}

module.exports = { userWith };

=============== FILE: e2e/SPECS.md ===============
Users the current specs ask for (via userWith):

- billing-settings.spec.ts     { role: 'admin', tier: 'enterprise' }
- readonly-guard.spec.ts       { role: 'read_only', tier: 'pro' }
- invite-flow.spec.ts          { role: 'manager', tier: 'starter' }
- free-limits.spec.ts          { role: 'member', tier: 'free' }
- suspended-banner.spec.ts     { role: 'admin', status: 'suspended' }

=============== FILE: ci-failures.txt ===============
E2E failures, last 20 runs on main (runs not listed passed)

run 4812  invite-flow.spec.ts      Error: no seeded user with role=manager tier=starter
run 4815  seed loader              error: duplicate key value violates unique constraint "users_email_key"
run 4819  readonly-guard.spec.ts   Error: no seeded user with role=read_only tier=pro
run 4819  suspended-banner.spec.ts Error: no seeded user with role=admin status=suspended
run 4823  billing-settings.spec.ts Error: no seeded user with role=admin tier=enterprise
run 4827  free-limits.spec.ts      Error: no seeded user with role=member tier=free
run 4830  seed loader              error: duplicate key value violates unique constraint "users_email_key"

=============== FILE: test/seed.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildUsers } = require('../scripts/seed');

test('builds 60 users at example.com', () => {
  const users = buildUsers();
  assert.equal(users.length, 60);
  for (const u of users) assert.match(u.email, /@example\.com$/);
});
