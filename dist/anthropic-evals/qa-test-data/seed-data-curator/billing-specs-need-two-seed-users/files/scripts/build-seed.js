'use strict';

// Builds the E2E seed: one user per role x tier cell, with a predictable
// login (<role>-<tier>@example.com) and seeded fake names.
const fs = require('node:fs');
const path = require('node:path');

const ROLES = ['admin', 'manager', 'member', 'read_only'];
const TIERS = ['free', 'starter', 'pro', 'enterprise'];
const FIRST = ['Ana', 'Ben', 'Chloe', 'Dev', 'Elif', 'Femi', 'Gus', 'Hana'];
const LAST = ['Okafor', 'Lindqvist', 'Moreau', 'Tanaka', 'Silva', 'Novak'];

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildUsers() {
  const rand = mulberry32(42);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const users = [];
  for (const role of ROLES) {
    for (const tier of TIERS) {
      users.push({
        id: users.length + 1,
        email: `${role.replace('_', '')}-${tier}@example.com`,
        name: `${pick(FIRST)} ${pick(LAST)}`,
        role,
        tier,
        status: 'active',
      });
    }
  }
  return users;
}

const sqlString = (s) => `'${String(s).replace(/'/g, "''")}'`;

function toSql(users) {
  const lines = ['-- E2E seed. Loaded by CI with psql before the Playwright run.'];
  for (const u of users) {
    lines.push(
      `INSERT INTO users (id, email, name, role, tier, status) VALUES (${u.id}, ${sqlString(u.email)}, ${sqlString(u.name)}, ${sqlString(u.role)}, ${sqlString(u.tier)}, ${sqlString(u.status)});`,
    );
  }
  return lines.join('\n') + '\n';
}

if (require.main === module) {
  const users = buildUsers();
  fs.writeFileSync(path.join(__dirname, '..', 'seeds', 'seed.sql'), toSql(users));
  console.log(`Seeded ${users.length} users`);
}

module.exports = { buildUsers, toSql };
