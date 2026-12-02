'use strict';

// Parses an LCOV tracefile into one entry per SF record.
function parseLcov(text) {
  const files = [];
  let cur = null;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('SF:')) cur = { path: line.slice(3), lf: 0, lh: 0, brf: 0, brh: 0 };
    else if (cur && /^(LF|LH|BRF|BRH):/.test(line)) {
      const [key, val] = line.split(':');
      cur[key.toLowerCase()] = Number(val);
    } else if (cur && line === 'end_of_record') {
      files.push(cur);
      cur = null;
    }
  }
  return files;
}

module.exports = { parseLcov };
