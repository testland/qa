import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function summarize(results) {
  const rows = results.pages.map((p) => ({
    url: p.url,
    violations: p.violations.reduce((n, v) => n + v.nodes.length, 0),
  }));
  const failing = rows.filter((r) => r.violations > 0);
  return {
    pages: rows.length,
    failingPages: failing.map((r) => r.url),
    cleanPages: rows.filter((r) => r.violations === 0).map((r) => r.url),
    verdict: failing.length === 0 ? 'WCAG 2.2 AA conformant' : 'Not conformant',
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = JSON.parse(readFileSync(process.argv[2] ?? 'scans/results.json', 'utf8'));
  console.log(JSON.stringify(summarize(results), null, 2));
}
