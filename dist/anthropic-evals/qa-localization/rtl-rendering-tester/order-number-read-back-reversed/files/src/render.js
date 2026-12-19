'use strict';

const messages = require('./messages');

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur']);
const SUPPORT_PHONE = '+44 20 7946 0958';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => escapeHtml(values[key]));
}

function renderShippedEmail(order, lang) {
  const m = messages[lang] ? messages[lang] : messages.en;
  const code = messages[lang] ? lang : 'en';
  const dir = RTL_LANGS.has(code) ? 'rtl' : 'ltr';
  const values = { orderNumber: order.number, carrier: order.carrier, phone: SUPPORT_PHONE };
  return [
    `<!doctype html><html lang="${code}" dir="${dir}"><body>`,
    `<p>${fill(m.shipped, values)}</p>`,
    `<p>${fill(m.help, values)}</p>`,
    '</body></html>',
  ].join('\n');
}

module.exports = { renderShippedEmail, SUPPORT_PHONE };
