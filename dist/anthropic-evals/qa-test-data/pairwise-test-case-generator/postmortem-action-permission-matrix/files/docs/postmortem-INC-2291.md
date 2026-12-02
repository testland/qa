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
