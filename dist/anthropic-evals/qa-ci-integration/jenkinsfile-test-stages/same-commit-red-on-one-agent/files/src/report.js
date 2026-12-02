// Largest invoices first, for the monthly report.
function topInvoices(rows, n = 5) {
  return rows.toSorted((a, b) => b.amount - a.amount).slice(0, n);
}

module.exports = { topInvoices };
