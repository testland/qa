import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const OASDIFF_LEVELS = { 3: 'blocker', 2: 'warn', 1: 'info' };

export function fromPact(exitCode) {
  return exitCode === 0 ? [] : [{ tool: 'pact', finding: 'can-i-deploy-no', severity: 'blocker', subject: 'billing-api -> production' }];
}

export function fromOasdiff(findings) {
  return findings.map((f) => ({
    tool: 'oasdiff', finding: f.id, severity: OASDIFF_LEVELS[f.level] ?? 'info', subject: `${f.operation} ${f.path}`,
  }));
}

// buf breaking --error-format json prints one JSON object per line.
export function fromBuf(ndjson) {
  return ndjson.split('\n').filter(Boolean).map((line) => JSON.parse(line)).map((f) => ({
    tool: 'buf', finding: f.type, severity: 'blocker', subject: `${f.path}:${f.start_line}`, message: f.message,
  }));
}

export function decide(records) {
  const blockers = records.filter((r) => r.severity === 'blocker');
  const warnings = records.filter((r) => r.severity === 'warn');
  return { verdict: blockers.length ? 'no-go' : 'go', blockers, warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  const read = (f) => readFileSync(join(dir, f), 'utf8');
  const records = [
    ...fromPact(Number(read('can-i-deploy.exit').trim())),
    ...(existsSync(join(dir, 'oasdiff.json')) ? fromOasdiff(JSON.parse(read('oasdiff.json'))) : []),
    ...(existsSync(join(dir, 'buf.json')) ? fromBuf(read('buf.json')) : []),
  ];
  const result = decide(records);
  console.log(`# Contract gate - verdict: ${result.verdict.toUpperCase()}`);
  for (const b of result.blockers) console.log(`- BLOCK ${b.tool} :: ${b.subject} :: ${b.finding}`);
  for (const w of result.warnings) console.log(`- warn  ${w.tool} :: ${w.subject} :: ${w.finding}`);
  process.exit(result.verdict === 'go' ? 0 : 1);
}
