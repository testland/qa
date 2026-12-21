import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const OASDIFF_LEVELS = { 3: 'blocker', 2: 'warn', 1: 'info' };

export function fromOasdiff(findings) {
  return findings.map((f) => ({
    tool: 'oasdiff', finding: f.id, severity: OASDIFF_LEVELS[f.level] ?? 'info',
    subject: `${f.operation} ${f.path}`, message: f.text,
  }));
}

// buf breaking --error-format json: one JSON object per line.
export function fromBuf(ndjson) {
  return ndjson.split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((f) => ({
    tool: 'buf', finding: f.type, severity: 'blocker', subject: f.path, message: f.message,
  }));
}

export function decide(records) {
  const blockers = records.filter((r) => r.severity === 'blocker');
  const warnings = records.filter((r) => r.severity === 'warn');
  return { verdict: blockers.length ? 'no-go' : 'go', blockers, warnings };
}

export function render(result) {
  const lines = [`# Contract gate - verdict: ${result.verdict.toUpperCase()}`];
  for (const b of result.blockers) lines.push(`- BLOCK ${b.tool} :: ${b.subject} :: ${b.finding} :: ${b.message}`);
  for (const w of result.warnings) lines.push(`- warn  ${w.tool} :: ${w.subject} :: ${w.finding} :: ${w.message}`);
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.argv[2];
  const records = [
    ...fromOasdiff(JSON.parse(readFileSync(join(dir, 'oasdiff.json'), 'utf8'))),
    ...fromBuf(readFileSync(join(dir, 'buf.json'), 'utf8')),
  ];
  const result = decide(records);
  console.log(render(result));
  process.exit(result.verdict === 'go' ? 0 : 1);
}
