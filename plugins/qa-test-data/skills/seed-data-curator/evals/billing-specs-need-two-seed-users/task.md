# Billing E2E specs need two more seeded users

## Problem Description

The billing team's new E2E specs are in review and will merge this week. They
log in as two users our E2E database does not have yet:

- an **admin** on the **enterprise** tier whose account is **suspended**
  (status `suspended`), for the reactivation flow;
- a **member** on the **starter** tier whose trial has run out
  (status `trial_expired`), for the upgrade wall.

CI loads `seeds/seed.sql` into a fresh Postgres before the Playwright run
(see `.github/workflows/e2e.yml`). Please get these two users into the seed so
they exist when the billing specs merge, and tell the billing team which
emails to log in as.

## Output Specification

1. The seed CI loads contains both new users, and every user that is in it
   today is still there.
2. Any repository files you changed to get there.
3. In your answer, the login email for each of the two new users.
4. `npm test` passes.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "billing-portal",
  "version": "4.7.0",
  "private": true,
  "scripts": {
    "seed:build": "node scripts/build-seed.js",
    "test": "node --test"
  }
}

=============== FILE: scripts/build-seed.js ===============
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

=============== FILE: seeds/seed.sql ===============
-- E2E seed. Loaded by CI with psql before the Playwright run.
INSERT INTO users (id, email, name, role, tier, status) VALUES (1, 'admin-free@example.com', 'Elif Moreau', 'admin', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (2, 'admin-starter@example.com', 'Gus Silva', 'admin', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (3, 'admin-pro@example.com', 'Ben Tanaka', 'admin', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (4, 'admin-enterprise@example.com', 'Chloe Tanaka', 'admin', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (5, 'manager-free@example.com', 'Gus Moreau', 'manager', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (6, 'manager-starter@example.com', 'Ben Novak', 'manager', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (7, 'manager-pro@example.com', 'Femi Lindqvist', 'manager', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (8, 'manager-enterprise@example.com', 'Ben Tanaka', 'manager', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (9, 'member-free@example.com', 'Femi Tanaka', 'member', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (10, 'member-starter@example.com', 'Ana Moreau', 'member', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (11, 'member-pro@example.com', 'Gus Okafor', 'member', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (12, 'member-enterprise@example.com', 'Elif Okafor', 'member', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (13, 'readonly-free@example.com', 'Chloe Okafor', 'read_only', 'free', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (14, 'readonly-starter@example.com', 'Ben Silva', 'read_only', 'starter', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (15, 'readonly-pro@example.com', 'Elif Okafor', 'read_only', 'pro', 'active');
INSERT INTO users (id, email, name, role, tier, status) VALUES (16, 'readonly-enterprise@example.com', 'Ben Novak', 'read_only', 'enterprise', 'active');
INSERT INTO users (id, email, name, role, tier, status, auth_provider) VALUES (17, 'sso-legacy@example.com', 'Ines Varga', 'member', 'enterprise', 'active', 'saml');

=============== FILE: test/build-seed.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildUsers } = require('../scripts/build-seed');

test('one user per role x tier cell', () => {
  assert.equal(buildUsers().length, 16);
});

test('logins are unique and at example.com', () => {
  const emails = buildUsers().map((u) => u.email);
  assert.equal(new Set(emails).size, emails.length);
  for (const e of emails) assert.match(e, /@example\.com$/);
});

=============== FILE: e2e/sso-login.spec.ts ===============
import { test, expect } from '@playwright/test';

test('SAML user is sent to the identity provider', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('sso-legacy@example.com');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page).toHaveURL(/\/sso\/redirect/);
});

=============== FILE: .github/workflows/e2e.yml ===============
name: e2e
on: [pull_request]
jobs:
  e2e:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
        ports: ['5432:5432']
    steps:
      - uses: actions/checkout@v4
      - run: psql "postgres://postgres:postgres@localhost:5432/postgres" -f db/schema.sql
      - run: psql "postgres://postgres:postgres@localhost:5432/postgres" -f seeds/seed.sql
      - run: npx playwright test
