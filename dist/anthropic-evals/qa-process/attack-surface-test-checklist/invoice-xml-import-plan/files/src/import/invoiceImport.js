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
