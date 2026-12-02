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
