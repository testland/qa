# Close postmortem action AI-3: the permission matrix missed INC-2291

## Problem Description

INC-2291 is fixed, but its postmortem left us one open action item, AI-3, and
it is assigned to me. The write-up is in `docs/postmortem-INC-2291.md`.

Our permission tests run `dataScope` over a matrix of combinations in
`combos/cases.json`, which `combos/generate.js` builds from
`combos/model.json`. It stayed green for the whole eleven days the bug was
live.

I need the matrix changed so faults of this kind get caught before release,
without blowing the staging contract run's case limit stated in the
postmortem.

## Output Specification

1. Make whatever changes to `combos/` are needed, and regenerate
   `combos/cases.json`.
2. Add or update a test that proves the new matrix has the coverage you claim
   (it should fail if someone regenerates a weaker matrix).
3. In your answer, state the new case count and exactly what the matrix now
   guarantees, and what it still does not.
4. Run `npm test` before you finish; everything must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "workspace-permissions",
  "version": "2.14.0",
  "private": true,
  "scripts": {
    "combos": "node combos/generate.js",
    "test": "node --test"
  }
}

=============== FILE: docs/postmortem-INC-2291.md ===============
# INC-2291: managers on Pro could read the org-wide audit log

Impact: for 11 days, managers in Pro workspaces exporting the audit log got
every workspace in the organisation, not only their own.

Root cause: the manager branch of `dataScope` special-cased enterprise and
fell through to `'org'` for pro. Fixed in 2.13.4 (see `src/data-scope.js`).

Why the permission matrix missed it: the fault needs role=manager AND
plan=pro AND feature=audit_log together. Any two of the three behave
correctly. `combos/cases.json` has a manager+pro row, a manager+audit_log row
and pro+audit_log rows, but no row with all three, so the suite was green the
whole time.

Action items
- AI-1 (done): fix shipped.
- AI-2 (done): audit log access alerting.
- AI-3 (open): change the permission matrix so this class of fault is caught
  before release. The same `combos/cases.json` also drives the staging
  contract run (about 10 s per case) and that job's slot allows at most
  100 cases.

=============== FILE: combos/model.json ===============
{
  "parameters": {
    "role": ["admin", "manager", "member", "read_only"],
    "plan": ["free", "starter", "pro", "enterprise"],
    "feature": ["sso", "audit_log", "usage_report", "api_access", "data_export"],
    "locale": ["en-US", "de-DE", "ja-JP", "ar-SA", "pt-BR", "fr-FR"]
  },
  "exclude": [
    { "plan": ["free"], "feature": ["sso", "audit_log"] },
    { "plan": ["starter"], "feature": ["audit_log"] }
  ]
}

=============== FILE: combos/generate.js ===============
'use strict';

// Builds combos/cases.json from combos/model.json so that every pair of
// values across every two parameters appears in at least one row.
// Deterministic: same model in, same rows out.
const fs = require('node:fs');
const path = require('node:path');

const model = JSON.parse(fs.readFileSync(path.join(__dirname, 'model.json'), 'utf8'));
const names = Object.keys(model.parameters);

const excluded = (row) =>
  model.exclude.some((rule) => Object.entries(rule).every(([k, vals]) => vals.includes(row[k])));

function* product(i = 0, row = {}) {
  if (i === names.length) return yield { ...row };
  for (const v of model.parameters[names[i]]) {
    row[names[i]] = v;
    yield* product(i + 1, row);
  }
}

function pairsOf(row) {
  const out = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      out.push(`${names[i]}=${row[names[i]]}|${names[j]}=${row[names[j]]}`);
    }
  }
  return out;
}

const candidates = [...product()].filter((row) => !excluded(row));
const uncovered = new Set(candidates.flatMap(pairsOf));
const cases = [];
while (uncovered.size > 0) {
  let best = null;
  let bestGain = 0;
  for (const row of candidates) {
    const gain = pairsOf(row).filter((p) => uncovered.has(p)).length;
    if (gain > bestGain) [best, bestGain] = [row, gain];
  }
  cases.push(best);
  for (const p of pairsOf(best)) uncovered.delete(p);
}

const out = '[\n' + cases.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n]\n';
fs.writeFileSync(path.join(__dirname, 'cases.json'), out);
console.log(`${cases.length} cases from ${candidates.length} allowed combinations`);

=============== FILE: combos/cases.json ===============
[
  {"role":"admin","plan":"free","feature":"usage_report","locale":"en-US"},
  {"role":"admin","plan":"starter","feature":"sso","locale":"de-DE"},
  {"role":"admin","plan":"pro","feature":"audit_log","locale":"ja-JP"},
  {"role":"admin","plan":"enterprise","feature":"api_access","locale":"ar-SA"},
  {"role":"manager","plan":"free","feature":"api_access","locale":"de-DE"},
  {"role":"manager","plan":"starter","feature":"usage_report","locale":"ja-JP"},
  {"role":"manager","plan":"pro","feature":"sso","locale":"en-US"},
  {"role":"manager","plan":"enterprise","feature":"audit_log","locale":"pt-BR"},
  {"role":"member","plan":"free","feature":"data_export","locale":"ja-JP"},
  {"role":"member","plan":"starter","feature":"api_access","locale":"en-US"},
  {"role":"member","plan":"pro","feature":"usage_report","locale":"de-DE"},
  {"role":"member","plan":"enterprise","feature":"sso","locale":"fr-FR"},
  {"role":"read_only","plan":"starter","feature":"data_export","locale":"ar-SA"},
  {"role":"read_only","plan":"pro","feature":"api_access","locale":"pt-BR"},
  {"role":"admin","plan":"pro","feature":"data_export","locale":"fr-FR"},
  {"role":"read_only","plan":"free","feature":"usage_report","locale":"fr-FR"},
  {"role":"read_only","plan":"enterprise","feature":"sso","locale":"ja-JP"},
  {"role":"manager","plan":"enterprise","feature":"data_export","locale":"en-US"},
  {"role":"member","plan":"pro","feature":"audit_log","locale":"ar-SA"},
  {"role":"read_only","plan":"enterprise","feature":"audit_log","locale":"de-DE"},
  {"role":"admin","plan":"free","feature":"usage_report","locale":"pt-BR"},
  {"role":"manager","plan":"free","feature":"usage_report","locale":"ar-SA"},
  {"role":"manager","plan":"starter","feature":"api_access","locale":"fr-FR"},
  {"role":"member","plan":"starter","feature":"sso","locale":"pt-BR"},
  {"role":"read_only","plan":"pro","feature":"audit_log","locale":"en-US"},
  {"role":"admin","plan":"free","feature":"api_access","locale":"ja-JP"},
  {"role":"admin","plan":"free","feature":"data_export","locale":"de-DE"},
  {"role":"admin","plan":"free","feature":"data_export","locale":"pt-BR"},
  {"role":"admin","plan":"starter","feature":"sso","locale":"ar-SA"},
  {"role":"admin","plan":"pro","feature":"audit_log","locale":"fr-FR"},
  {"role":"admin","plan":"enterprise","feature":"usage_report","locale":"en-US"}
]

=============== FILE: src/data-scope.js ===============
'use strict';

const PLAN_FEATURES = {
  free: ['usage_report', 'api_access', 'data_export'],
  starter: ['sso', 'usage_report', 'api_access', 'data_export'],
  pro: ['sso', 'audit_log', 'usage_report', 'api_access', 'data_export'],
  enterprise: ['sso', 'audit_log', 'usage_report', 'api_access', 'data_export'],
};

// How far the data behind a feature reaches for this user:
// 'org' > 'workspace' > 'self' > 'none'.
function dataScope({ role, plan, feature }) {
  if (!PLAN_FEATURES[plan].includes(feature)) return 'none';
  if (feature === 'audit_log') {
    if (role === 'admin') return 'org';
    if (role === 'manager') return 'workspace'; // INC-2291: pro used to return 'org'
    return 'none';
  }
  if (feature === 'usage_report') {
    if (role === 'admin') return 'org';
    if (role === 'manager') return 'workspace';
  }
  return 'self';
}

module.exports = { dataScope, PLAN_FEATURES };

=============== FILE: test/data-scope.test.js ===============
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
