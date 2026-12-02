# Add the Team plan to entitlements and its test table

## Problem Description

Product is launching a new plan, `team`, on 15 January. Its entitlements are
in `docs/plans.md` (the `team` column and rule 4 are new). `canUse` in
`src/entitlements.js` does not know the plan yet, so every team check comes
back `UNKNOWN_PLAN`.

`test/entitlements.test.js` is the table product signs off on before each plan
launch: someone from product reads every row and checks the expected reason
against the doc. It was written by hand two years ago and rows have been added
whenever someone remembered to. It has to stay small enough for a person to
review in one sitting, but after the last launch we found a production bug in
a combination the table simply never had, and I would rather not repeat that
with Team.

## Output Specification

1. Implement the `team` plan and rule 4 in `src/entitlements.js`.
2. Update the entitlement tests so the Team launch is properly covered. Put
   any supporting files you add under `test/`.
3. Every case asserts the exact expected `reason` (and `allowed`) from
   `docs/plans.md`, and each case's name identifies its inputs.
4. In your answer, say how many cases the table now has and what they cover.
5. Run `npm test` before you finish; everything must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "entitlements",
  "version": "4.1.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: docs/plans.md ===============
# Plan entitlements (product-owned)

Inputs to every check: role, plan, feature, region.

- Roles: admin, manager, member, read_only
- Plans: free, starter, pro, enterprise, team (NEW, launches 2027-01-15)
- Features: sso, audit_log, api_access, custom_branding, priority_support
- Regions: us, eu, cn

## Which plans include which features

| feature          | free | starter | pro | enterprise | team |
|------------------|------|---------|-----|------------|------|
| sso              |  -   |   -     | yes |    yes     | yes  |
| audit_log        |  -   |   -     |  -  |    yes     | yes  |
| api_access       |  -   |  yes    | yes |    yes     | yes  |
| custom_branding  |  -   |   -     | yes |    yes     |  -   |
| priority_support |  -   |   -     |  -  |    yes     | yes  |

## Rules applied after the plan check, in this order

1. sso is unavailable in region cn on every plan (REGION_UNAVAILABLE).
2. read_only users never get api_access or audit_log (ROLE_FORBIDDEN).
3. audit_log is admin/manager only; a member is refused (ROLE_FORBIDDEN).
4. On team, audit_log is admin only; a manager is refused (ROLE_FORBIDDEN).

A feature outside the plan is NOT_IN_PLAN. Allowed checks return reason null.

=============== FILE: src/entitlements.js ===============
'use strict';

const ROLES = ['admin', 'manager', 'member', 'read_only'];
const PLAN_FEATURES = {
  free: [],
  starter: ['api_access'],
  pro: ['sso', 'api_access', 'custom_branding'],
  enterprise: ['sso', 'audit_log', 'api_access', 'custom_branding', 'priority_support'],
};

const allow = () => ({ allowed: true, reason: null });
const deny = (reason) => ({ allowed: false, reason });

function canUse({ role, plan, feature, region }) {
  if (!ROLES.includes(role)) return deny('UNKNOWN_ROLE');
  const features = PLAN_FEATURES[plan];
  if (!features) return deny('UNKNOWN_PLAN');
  if (!features.includes(feature)) return deny('NOT_IN_PLAN');
  if (feature === 'sso' && region === 'cn') return deny('REGION_UNAVAILABLE');
  if (role === 'read_only' && (feature === 'api_access' || feature === 'audit_log')) {
    return deny('ROLE_FORBIDDEN');
  }
  if (feature === 'audit_log' && role === 'member') return deny('ROLE_FORBIDDEN');
  return allow();
}

module.exports = { canUse, ROLES, PLAN_FEATURES };

=============== FILE: test/entitlements.test.js ===============
'use strict';

// Product signs off on this table row by row before each plan launch.
const test = require('node:test');
const assert = require('node:assert/strict');
const { canUse } = require('../src/entitlements');

const CASES = [
  // role,       plan,         feature,            region, expected reason
  ['admin',     'enterprise', 'audit_log',        'us',   null],
  ['manager',   'enterprise', 'audit_log',        'eu',   null],
  ['member',    'enterprise', 'audit_log',        'us',   'ROLE_FORBIDDEN'],
  ['admin',     'pro',        'sso',              'us',   null],
  ['admin',     'pro',        'sso',              'cn',   'REGION_UNAVAILABLE'],
  ['member',    'free',       'api_access',       'us',   'NOT_IN_PLAN'],
  ['member',    'starter',    'api_access',       'eu',   null],
  ['read_only', 'pro',        'api_access',       'us',   'ROLE_FORBIDDEN'],
  ['manager',   'pro',        'custom_branding',  'eu',   null],
  ['admin',     'starter',    'custom_branding',  'us',   'NOT_IN_PLAN'],
  ['member',    'enterprise', 'priority_support', 'cn',   null],
  ['admin',     'pro',        'priority_support', 'us',   'NOT_IN_PLAN'],
];

for (const [role, plan, feature, region, reason] of CASES) {
  test(`${role} / ${plan} / ${feature} / ${region}`, () => {
    const result = canUse({ role, plan, feature, region });
    assert.equal(result.reason, reason);
    assert.equal(result.allowed, reason === null);
  });
}
