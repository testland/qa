'use strict';

function formatOrderTime(isoUtc, locale) {
  return new Date(isoUtc).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}

module.exports = { formatOrderTime };
