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
