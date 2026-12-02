'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { dataScope } = require('../src/data-scope');
const cases = require('../combos/cases.json');

const RANK = { none: 0, self: 1, workspace: 2, org: 3 };
const CEILING = { admin: 'org', manager: 'workspace', member: 'self', read_only: 'self' };

for (const c of cases) {
  test(`${c.role} / ${c.plan} / ${c.feature} / ${c.locale}`, () => {
    const scope = dataScope(c);
    assert.ok(RANK[scope] <= RANK[CEILING[c.role]], `${c.role} reached ${scope}`);
  });
}
