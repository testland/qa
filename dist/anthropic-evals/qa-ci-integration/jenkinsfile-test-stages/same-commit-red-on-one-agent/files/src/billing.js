// The calendar day an invoice is billed on, as YYYY-MM-DD.
function billingDay(issuedAt) {
  const d = new Date(issuedAt);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

module.exports = { billingDay };
