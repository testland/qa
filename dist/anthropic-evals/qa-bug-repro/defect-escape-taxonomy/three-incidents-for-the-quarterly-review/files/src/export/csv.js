'use strict';

function quote(value) {
  const s = value == null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows, columns) {
  const header = columns.map(quote).join(',');
  const lines = rows.map((row) => columns.map((c) => quote(row[c])).join(','));
  return [header, ...lines].join('\r\n') + '\r\n';
}

module.exports = { toCsv };
