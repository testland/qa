'use strict';

const CASE = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
const attr = (s, k) => (new RegExp(`\\b${k}="([^"]*)"`).exec(s) || [])[1];

function parseJunit(xml) {
  const tests = [];
  for (const [, attrs, body = ''] of xml.matchAll(CASE)) {
    let status = 'passed';
    if (/<skipped\b/.test(body)) status = 'skipped';
    else if (/<(failure|error)\b/.test(body)) status = 'failed';
    const message = (/<(?:failure|error)\b[^>]*message="([^"]*)"/.exec(body) || [])[1] || '';
    tests.push({ name: attr(attrs, 'name'), time: Number(attr(attrs, 'time') || 0), status, message });
  }
  return tests;
}

module.exports = { parseJunit };
