import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// oasdiff levels: 1 = ERR (most severe) ... 3 = INFO, like syslog priorities
const OASDIFF = { 1: 'blocker', 2: 'warn', 3: 'info' };

export function fromPact(stdout) {
  return /Computer says no/.test(stdout)
    ? [{ tool: 'pact', finding: 'can-i-deploy-no', severity: 'blocker', subject: 'invoices-api -> production' }]
    : [];
}

export function fromOasdiff(findings) {
  return findings.map((f) => ({ tool: 'oasdiff', finding: f.id, severity: OASDIFF[f.level], subject: `${f.operation} ${f.path}` }));
}

// graphql-inspector diff output: one change per line, prefixed with a status symbol.
export function fromGraphql(text) {
  return text.split('\n').filter((l) => /^\[log\] [✖⚠✔]/.test(l)).map((l) => ({
    tool: 'graphql-inspector', finding: l.slice(6, 7), severity: l.includes('✔') ? 'info' : 'blocker', subject: l.slice(9),
  }));
}

export function decide(records) {
  const blockers = records.filter((r) => r.severity === 'blocker');
  return { verdict: blockers.length ? 'no-go' : 'go', blockers, warnings: records.filter((r) => r.severity === 'warn') };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  const read = (f) => readFileSync(join(dir, f), 'utf8');
  const result = decide([
    ...fromPact(read('can-i-deploy.txt')),
    ...fromOasdiff(JSON.parse(read('oasdiff.json'))),
    ...fromGraphql(read('graphql-inspector.txt')),
  ]);
  console.log(`# Contract gate - verdict: ${result.verdict.toUpperCase()}`);
  for (const b of result.blockers) console.log(`- BLOCK ${b.tool} :: ${b.subject}`);
  process.exit(result.verdict === 'go' ? 0 : 1);
}
