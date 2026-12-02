'use strict';

// Writes staging/users.json, which the staging bootstrap imports nightly.
const fs = require('node:fs');
const path = require('node:path');

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COUNTRIES = ['US', 'GB', 'DE', 'FR', 'BR', 'IN', 'JP', 'NG'];

function generateUsers(count = 200, seed = 7) {
  const rand = mulberry32(seed);
  const users = [];
  for (let i = 1; i <= count; i++) {
    const year = 1925 + Math.floor(rand() * 100);
    const month = 1 + Math.floor(rand() * 12);
    const day = 1 + Math.floor(rand() * 28);
    users.push({
      id: i,
      name: `User ${i}`,
      email: `user${i}@test.com`,
      dateOfBirth: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      country: COUNTRIES[Math.floor(rand() * COUNTRIES.length)],
    });
  }
  return users;
}

if (require.main === module) {
  const out = path.join(__dirname, '..', 'staging', 'users.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(generateUsers(), null, 2));
}

module.exports = { generateUsers };
