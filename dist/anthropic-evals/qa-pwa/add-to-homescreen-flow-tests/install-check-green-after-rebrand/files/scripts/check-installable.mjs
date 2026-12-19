import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Fails CI when a manifest change would stop browsers offering "Install".
export function checkManifest(manifest) {
  const problems = [];
  if (!manifest.name || !manifest.short_name) {
    problems.push('name and short_name are both required');
  }
  if (!manifest.start_url) {
    problems.push('start_url is required');
  }
  if (manifest.display !== 'standalone') {
    problems.push(`display must be "standalone", got "${manifest.display}"`);
  }
  const sizes = (manifest.icons ?? []).flatMap((icon) => (icon.sizes ?? '').split(' '));
  const largest = Math.max(0, ...sizes.map((s) => parseInt(s, 10) || 0));
  if (largest < 192) {
    problems.push('needs at least one icon of 192px or larger');
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let failed = false;
  for (const file of process.argv.slice(2)) {
    const problems = checkManifest(JSON.parse(readFileSync(file, 'utf8')));
    for (const p of problems) console.error(`${file}: ${p}`);
    failed ||= problems.length > 0;
  }
  process.exit(failed ? 1 : 0);
}
