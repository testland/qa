# Manifest check stayed green while install disappeared after the rebrand

## Problem Description

After the rebrand merged (new icon set, and marketing linked our Android app from
the manifest), the install icon in Chrome's address bar and our own Install button
stopped appearing, on Android and on desktop. `npm run check:manifest` exists to
catch exactly this. It passed on that PR and it still passes.

Localisation has also added `public/manifest.de.webmanifest` for the German site.
When I point the check at it, it fails, and I can't tell whether the German
manifest is really broken or the check is wrong. Design picked `minimal-ui` for
the German site, and the German name is short, so they left out `short_name`.

## Output Specification

- Change `scripts/check-installable.mjs` so it fails on the manifest problems
  that stop Chromium from offering install, and only on those. CI must run it
  on both manifests.
- Cover the check in `scripts/check-installable.test.mjs` (`node --test`, no
  new packages).
- Fix whatever in the two manifests actually blocks install. Don't change
  anything in a manifest that isn't blocking.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "harbor-web",
  "version": "4.2.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "check:manifest": "node scripts/check-installable.mjs public/manifest.webmanifest"
  }
}

=============== FILE: scripts/check-installable.mjs ===============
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

=============== FILE: scripts/check-installable.test.mjs ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkManifest } from './check-installable.mjs';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8'));

test('shipped manifest is installable', () => {
  assert.deepEqual(checkManifest(load('manifest.webmanifest')), []);
});

=============== FILE: public/manifest.webmanifest ===============
{
  "name": "Harbor Notes",
  "short_name": "Harbor",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "background_color": "#0b1d2a",
  "theme_color": "#0b1d2a",
  "icons": [
    { "src": "/icons/harbor-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/harbor-384.png", "sizes": "384x384", "type": "image/png" },
    { "src": "/icons/harbor-1024-maskable.png", "sizes": "1024x1024", "type": "image/png", "purpose": "maskable" }
  ],
  "prefer_related_applications": true,
  "related_applications": [
    {
      "platform": "play",
      "url": "https://play.google.com/store/apps/details?id=com.example.harbor",
      "id": "com.example.harbor"
    }
  ]
}

=============== FILE: public/manifest.de.webmanifest ===============
{
  "name": "Harbor Notizen",
  "start_url": "/de/?source=pwa",
  "scope": "/de/",
  "display": "minimal-ui",
  "background_color": "#0b1d2a",
  "theme_color": "#0b1d2a",
  "icons": [
    { "src": "/icons/harbor-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/harbor-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [pull_request]
jobs:
  checks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm test
      - run: npm run check:manifest
