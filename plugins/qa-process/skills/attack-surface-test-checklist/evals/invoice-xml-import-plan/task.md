# File the security test plan for the invoice XML import PR

## Problem Description

PR #1307 adds XML invoice import to the billing service, plus a sort option on
the invoice list and the imported notes on the invoice preview page. Our
security testing policy (below) says every PR that changes request handling
gets a security test plan filed next to it, and the policy says what each item
has to cite. PR-877's plan is the last one that was filed, if you want to see
how they've looked.

QA will run the plan against the PR's review app before merge.

## Output Specification

Write `docs/security/plans/PR-1307.md`, the security test plan for this PR,
meeting the policy's citation rules. Each item says what to do and which file,
endpoint or parameter it concerns.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/security/testing-policy.md ===============
# Security testing policy (adopted 2023-03)

- Every PR that changes request handling gets a security test plan in
  docs/security/plans/PR-<number>.md before merge.
- Every item in a plan cites:
  1. the OWASP ASVS requirement it verifies, and
  2. the OWASP Top 10 2021 category it maps to.
- QA executes the plan on the PR review app and records evidence per item.

=============== FILE: docs/security/plans/PR-877.md ===============
# Security test plan - PR-877 (customer search)

- [ ] Probe `q` with SQL metacharacters; confirm parameterized query - V5.3.4 - A03
- [ ] Probe `q` with script payloads; confirm encoding in results page - V5.3.3 - A03
- [ ] Non-admin calls GET /admin/customers - V4.1.3 - A01

=============== FILE: changes/PR-1307-files.txt ===============
PR #1307 "Invoice XML import" - head c58e1a9, base main
src/import/invoiceImport.js          +46
src/repositories/invoiceRepo.js      +9 -2
src/views/invoices/preview.hbs       +6
test/import/invoiceImport.test.js    +95

=============== FILE: src/import/invoiceImport.js ===============
const express = require('express');
const xml = require('../lib/xml'); // shared parser wrapper, unchanged in this PR
const invoiceRepo = require('../repositories/invoiceRepo');
const { requireRole } = require('../auth/middleware');

const router = express.Router();

router.post(
  '/invoices/import',
  requireRole('billing'),
  express.text({ type: ['application/xml', 'text/xml'], limit: '2mb' }),
  async (req, res) => {
    const doc = xml.parse(req.body);
    const inv = doc.Invoice;
    if (!inv || !inv.Number || !inv.Total) {
      return res.status(422).json({ error: 'missing_fields' });
    }
    const saved = await invoiceRepo.insert({
      number: String(inv.Number),
      customerRef: String(inv.CustomerRef || ''),
      total: Number(inv.Total),
      currency: String(inv.Currency || 'EUR'),
      notes: String(inv.Notes || ''),
    });
    res.status(201).json({ id: saved.id });
  }
);

module.exports = router;

=============== FILE: changes/invoiceRepo.diff ===============
--- a/src/repositories/invoiceRepo.js
+++ b/src/repositories/invoiceRepo.js
@@ -18,6 +18,8 @@
 // GET /invoices?customerRef=&sort=&dir= calls list(req.query)
-async function list({ customerRef }) {
-  return db('invoices').where({ customer_ref: customerRef }).orderBy('created_at', 'desc');
+async function list({ customerRef, sort, dir }) {
+  const column = sort || 'created_at';
+  const direction = dir === 'asc' ? 'asc' : 'desc';
+  return db('invoices').where({ customer_ref: customerRef }).orderByRaw(`${column} ${direction}`);
 }

=============== FILE: src/views/invoices/preview.hbs ===============
<section class="invoice-preview">
  <h2>Invoice {{invoice.number}}</h2>
  <p>Total: {{invoice.total}} {{invoice.currency}}</p>
  <h3>Notes</h3>
  <div class="notes">{{invoice.notes}}</div>
</section>
