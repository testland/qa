'use strict';

const CASE = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
const attr = (s, k) => (new RegExp(`\\b${k}="([^"]*)"`).exec(s) || [])[1];

function parseJunit(xml) {
  const tests = [];
  for (const [, attrs, body = ''] of xml.matchAll(CASE)) {
    let status = 'passed';
    if (/<skipped\b/.test(body)) status = 'skipped';
    else if (/<(failure|error)\b/.test(body)) status = 'failed';
    tests.push({ name: attr(attrs, 'name'), classname: attr(attrs, 'classname'), status });
  }
  return tests;
}

module.exports = { parseJunit };
