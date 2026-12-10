import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OUTSIDE_MENTION, applyRewrites, checkMap, context7, directoryFrontmatter, linksTo, markdownCopy, nextVersion, textBytes, rewriteLinks, rewriteTarget, sitePage, type PackMap } from './build-packs.ts';

const where = new Map([
  ['plugins/qa-a/skills/one/SKILL.md', { pack: 'p1', dest: 'skills/one/SKILL.md' }],
  ['plugins/qa-a/skills/one/references/x.md', { pack: 'p1', dest: 'skills/one/references/x.md' }],
  ['plugins/qa-b/agents/critic.md', { pack: 'p1', dest: 'agents/critic.md' }],
  ['plugins/qa-c/skills/two/SKILL.md', { pack: 'p2', dest: 'skills/two/SKILL.md' }],
]);
const SRC = 'https://github.com/testland/qa';
const rw = (t: string, src = 'plugins/qa-a/skills/one/SKILL.md', dest = 'skills/one/SKILL.md', exists = () => false) =>
  rewriteTarget(t, src, dest, 'p1', where, SRC, exists);

describe('rewriteTarget', () => {
  it('keeps links inside the same skill', () => {
    expect(rw('references/x.md#step-2')).toBe('references/x.md#step-2');
  });
  it('re-points a cross-plugin link to its place in the same pack', () => {
    expect(rw('../../../qa-b/agents/critic.md')).toBe('../../agents/critic.md');
  });
  it('sends a link into another pack to its testland.io page', () => {
    expect(rw('../../../qa-c/skills/two/SKILL.md')).toBe('https://testland.io/plugins/qa-c/skills/two');
  });
  it('sends a link to a file outside plugins/ to GitHub when it exists', () => {
    expect(rw('../../../../docs/ROADMAP.md', undefined, undefined, () => true)).toBe(`${SRC}/blob/main/docs/ROADMAP.md`);
  });
  it('leaves absolute URLs, anchors and already-broken links alone', () => {
    expect(rw('https://example.com/a.md')).toBe('https://example.com/a.md');
    expect(rw('#usage')).toBe('#usage');
    expect(rw('../../../../docs/missing.md')).toBe('../../../../docs/missing.md');
  });
});

describe('sitePage', () => {
  it('maps skills, agents and plugins', () => {
    expect(sitePage('plugins/qa-x/skills/s/references/r.md')).toBe('https://testland.io/plugins/qa-x/skills/s');
    expect(sitePage('plugins/qa-x/agents/a.md')).toBe('https://testland.io/plugins/qa-x/agents/a');
    expect(sitePage('plugins/qa-x/README.md')).toBe('https://testland.io/plugins/qa-x');
  });
});

describe('rewriteLinks', () => {
  it('rewrites inline links and reference definitions but not code fences', () => {
    const text = ['[a](x.md) and [b](y.md "title")', '[ref]: z.md', '```', '[c](x.md)', '```'].join('\n');
    const out = rewriteLinks(text, (t) => `new/${t}`);
    expect(out.split('\n')).toEqual(['[a](new/x.md) and [b](new/y.md "title")', '[ref]: new/z.md', '```', '[c](x.md)', '```']);
  });
  it('rewrites links in a markdown fence, the shape of an agent report template', () => {
    const text = ['```markdown', '[d](x.md)', '```', '```ts', '[e](x.md)', '```'].join('\n');
    const out = rewriteLinks(text, (t) => `new/${t}`);
    expect(out.split('\n')).toEqual(['```markdown', '[d](new/x.md)', '```', '```ts', '[e](x.md)', '```']);
  });
});

describe('linksTo', () => {
  const src = 'plugins/p/skills/s/SKILL.md';
  const left = new Set(['plugins/p/skills/s/references/gone.md']);
  it('finds inline and reference links to a left-out file', () => {
    const text = 'See [gone](references/gone.md#x).\n[g]: references/gone.md\n[kept](references/kept.md)';
    expect(linksTo(text, src, left)).toEqual(['references/gone.md#x', 'references/gone.md']);
  });
  it('ignores code fences, other files and absolute URLs', () => {
    const text = '```\n[gone](references/gone.md)\n```\n[k](references/kept.md) [u](https://x.test/references/gone.md)';
    expect(linksTo(text, src, left)).toEqual([]);
  });
});

describe('OUTSIDE_MENTION', () => {
  it('flags file mentions that could point outside the project', () => {
    for (const line of ['cap("app", @"C:\\Windows\\notepad.exe");', 'curl -d @"$f" http://x', '@~/notes.md', 'see @.env', '@/etc/hosts']) {
      expect(OUTSIDE_MENTION.test(line), line).toBe(true);
    }
  });
  it('leaves package scopes, decorators and in-word or quoted @ alone', () => {
    for (const line of ['npm i @playwright/test', '@pytest.fixture', 'Launch(@"C:\\App.exe")', 'curl -d "@$f"', '-d @hasura/fixture.json', 'user@example.com', '@{ status = 1 }']) {
      expect(OUTSIDE_MENTION.test(line), line).toBe(false);
    }
  });
});

describe('checkMap', () => {
  const map: PackMap = {
    repository: '',
    sourceRepository: '',
    homepage: '',
    packs: [
      { name: 'p1', displayName: 'P1', description: '', keywords: [], examplePrompts: ['a', 'b', 'c'], plugins: ['qa-a', 'qa-b'] },
      { name: 'p2', displayName: 'P2', description: '', keywords: [], examplePrompts: ['a', 'b', 'c'], plugins: ['qa-b'] },
    ],
    recipes: [{ role: 'R', packs: ['p1', 'p3'] }],
  };
  it('flags duplicates, missing plugins and unknown recipe packs', () => {
    const problems = checkMap(map, ['qa-a', 'qa-b', 'qa-c']);
    expect(problems).toContain('plugin qa-b is in both p1 and p2');
    expect(problems).toContain('plugin qa-c is in no pack; add it to packs/packs.json');
    expect(problems).toContain('recipe R names unknown pack p3');
  });
});

describe('context7', () => {
  const map = JSON.parse(readFileSync(join(process.cwd(), 'packs', 'packs.json'), 'utf8')) as PackMap;
  const cfg = JSON.parse(context7(map, 329, 73)) as { url: string; projectTitle: string; description: string; rules: string[] };
  it('carries the claim url for the library', () => {
    expect(cfg.url).toBe('https://context7.com/testland/qa-skills');
  });
  it('stays inside the Context7 schema limits', () => {
    expect(cfg.projectTitle.length).toBeLessThanOrEqual(100);
    expect(cfg.description.length).toBeGreaterThanOrEqual(10);
    expect(cfg.description.length).toBeLessThanOrEqual(500);
    expect(cfg.rules.length).toBeLessThanOrEqual(50);
    for (const r of cfg.rules) expect(r.length).toBeLessThanOrEqual(255);
  });
  it('tells agents how to install the packs and names every pack', () => {
    const rules = cfg.rules.join('\n');
    expect(rules).toContain('/plugin marketplace add testland/qa-skills');
    expect(rules).toContain('/plugin install testland-essentials@testland-qa-skills');
    for (const p of map.packs) expect(rules).toContain(p.name);
  });
});

describe('nextVersion', () => {
  const prev = { version: '1.2.3', hash: 'h', skills: ['a'], agents: [] };
  it('starts new packs at 1.0.0 and keeps unchanged ones', () => {
    expect(nextVersion(undefined, 'h', ['a'], [])).toBe('1.0.0');
    expect(nextVersion(prev, 'h', ['a'], [])).toBe('1.2.3');
  });
  it('bumps patch for edits and minor for added or removed components', () => {
    expect(nextVersion(prev, 'h2', ['a'], [])).toBe('1.2.4');
    expect(nextVersion(prev, 'h2', ['a', 'b'], [])).toBe('1.3.0');
  });
});

describe('directoryFrontmatter', () => {
  const packs = new Map([['wcag-color-contrast', 'testland-web'], ['ci-failure-triage', 'testland-manual-testing']]);
  it('keeps only name and description on a skill', () => {
    const src = '---\nname: one\ndescription: "Use for one."\nmetadata:\n  keywords:\n    - a\n  version: 1.0.0\n---\n\n# one\n';
    expect(directoryFrontmatter(src, 'skills/one/SKILL.md', packs)).toBe('---\nname: one\ndescription: "Use for one."\n---\n\n# one\n');
  });
  it('turns an agent skills preload into a body line and adds Skill to its tools', () => {
    const src = '---\nname: critic\ndescription: "Reviews."\ntools: "Read, Grep"\nmodel: sonnet\nskills:\n  - wcag-color-contrast\n  - ci-failure-triage\n---\n\nBody.\n';
    expect(directoryFrontmatter(src, 'agents/critic.md', packs)).toBe(
      '---\nname: critic\ndescription: "Reviews."\ntools: "Read, Grep, Skill"\nmodel: sonnet\n---\n\n' +
        'Before you start, load these skills with the Skill tool: `testland-web:wcag-color-contrast`, `testland-manual-testing:ci-failure-triage`.\n\nBody.\n',
    );
  });
  it('leaves references and other files alone', () => {
    const src = '---\nfoo: bar\n---\ntext\n';
    expect(directoryFrontmatter(src, 'skills/one/references/x.md', packs)).toBe(src);
  });
});

describe('markdownCopy', () => {
  it('wraps a script in a code block named after its path', () => {
    const md = markdownCopy('print("hi")\n', 'scripts/check.py');
    expect(md.startsWith('# scripts/check.py\n')).toBe(true);
    expect(md).toContain('```python\nprint("hi")\n```\n');
  });
  it('uses a longer fence than any backtick run in the file, and text for unknown types', () => {
    const md = markdownCopy('a ```` b', 'notes.cfg');
    expect(md).toContain('`````text\na ```` b\n`````');
  });
});

describe('textBytes', () => {
  it('counts every file but images, in UTF-8 bytes', () => {
    const files = new Map([
      ['README.md', 'ab'],
      ['skills/x/SKILL.md', 'é'],
      ['.claude-plugin/icon.png', 'x'.repeat(1000)],
    ]);
    expect(textBytes(files)).toBe(4);
  });
});

describe('applyRewrites', () => {
  const r = (from: string, to: string) => ({ file: 'f.md', reason: 'test', from, to });

  it('replaces every occurrence, in order', () => {
    const text = 'a\ncurl x | bash\n  curl x | bash\n';
    const res = applyRewrites(text, [r('curl x | bash', '# install x'), r('# install x', '# see x docs')]);
    expect(res.text).toBe('a\n# see x docs\n  # see x docs\n');
    expect(res.unmatched).toEqual([]);
  });

  it('reports a rewrite whose text is gone and leaves the file as it was', () => {
    const res = applyRewrites('a\nb\n', [r('missing', 'x')]);
    expect(res.text).toBe('a\nb\n');
    expect(res.unmatched.map((u) => u.from)).toEqual(['missing']);
  });
});

describe('packs/directory-overrides.json', () => {
  const overrides = JSON.parse(readFileSync(join(process.cwd(), 'packs', 'directory-overrides.json'), 'utf8')) as {
    excludeSkills: Record<string, string>;
    excludeAgents?: Record<string, string>;
    excludeFiles?: Record<string, string>;
    rewrites: { file: string; reason: string; from: string; to: string }[];
  };

  it('gives a reason for every entry and changes something', () => {
    for (const reason of Object.values(overrides.excludeSkills)) expect(reason.length).toBeGreaterThan(0);
    for (const reason of Object.values(overrides.excludeAgents ?? {})) expect(reason.length).toBeGreaterThan(0);
    for (const [file, reason] of Object.entries(overrides.excludeFiles ?? {})) {
      expect(reason.length, file).toBeGreaterThan(0);
      expect(() => readFileSync(join(process.cwd(), file)), file).not.toThrow();
    }
    for (const w of overrides.rewrites) {
      expect(w.reason.length, w.file).toBeGreaterThan(0);
      expect(w.from, w.file).not.toBe(w.to);
      const fences = (t: string) => t.split('\n').filter((l) => /^\s*(```|~~~)/.test(l)).length;
      expect(fences(w.to) % 2, `${w.file}: code fences`).toBe(fences(w.from) % 2);
    }
  });

  it('leaves no download-and-run command in a rewritten file', () => {
    for (const file of new Set(overrides.rewrites.map((w) => w.file))) {
      const { text } = applyRewrites(readFileSync(join(process.cwd(), file), 'utf8'), overrides.rewrites.filter((w) => w.file === file));
      expect(text, file).not.toMatch(/curl[^\n|]*\|\s*(ba)?sh|\buvx\s|pipx run|curl -[A-Za-z]*[LO][A-Za-z]* \S*(releases|download)|wget \S*releases|git clone|git\+https|plugin install https/);
    }
  });

  it('leaves no attack string, script payload or process kill in a rewritten file', () => {
    for (const file of new Set(overrides.rewrites.map((w) => w.file))) {
      const { text } = applyRewrites(readFileSync(join(process.cwd(), file), 'utf8'), overrides.rewrites.filter((w) => w.file === file));
      expect(text, file).not.toMatch(/\/etc\/(passwd|shadow)|169\.254\.169\.254|metadata\.google\.internal|;\s*DROP TABLE|Bash\((dropdb|docker exec)|allowInjection: true|proxyOnce|\/var\/run\/docker\.sock|<script>alert|onerror=alert|' OR '1'='1|pkill -f|execSync\(/);
    }
  });

  it('leaves no sign-in, signing step, credential read or per-item lookup in a rewritten Security pack file', () => {
    const security = /^plugins\/(qa-security-scanning|qa-fuzz-testing)\//;
    for (const file of new Set(overrides.rewrites.map((w) => w.file).filter((f) => security.test(f)))) {
      const { text } = applyRewrites(readFileSync(join(process.cwd(), file), 'utf8'), overrides.rewrites.filter((w) => w.file === file));
      expect(text, file).not.toMatch(/snyk auth|cosign attest|vexctl attest|api\.first\.org|\$\(cat [^)]*token|aws s3 cp|WebFetch|Use proactively|--config auto|-Dsonar\.token|TruffleHog live/);
    }
  });

  it('leaves no vendor sign-in, account key or upload to a hosted service in a rewritten file', () => {
    for (const file of new Set(overrides.rewrites.map((w) => w.file))) {
      const { text } = applyRewrites(readFileSync(join(process.cwd(), file), 'utf8'), overrides.rewrites.filter((w) => w.file === file));
      expect(text, file).not.toMatch(/atlas login|snyk (auth|test|monitor)|gremlin (attack|auth|halt|env)|percy exec|CYPRESS_RECORD_KEY|record: true|web-ext sign|WEB_EXT_API|codecov\/codecov-action|codecov\/upload|LANGFUSE_|SONAR_TOKEN|GITLEAKS_LICENSE|buf_api_token|LHCI_GITHUB_APP_TOKEN|temporary-public-storage|Bash\((web-ext|curl) \*\)/);
    }
  });

  it('leaves no result upload, API pull or linked hand-off in the rewritten Test Review agent', () => {
    const file = 'plugins/qa-test-reporting/agents/daily-test-suite-aggregator.md';
    const { text } = applyRewrites(readFileSync(join(process.cwd(), file), 'utf8'), overrides.rewrites.filter((w) => w.file === file));
    expect(text).not.toMatch(/currents-integration|test-management-sync|API endpoint|Hand off to \[/);
  });

  it('leaves no environment key or unpinned install in a rewritten Auth and Payments file', () => {
    const authPayments = /^plugins\/(qa-auth-flows|qa-payment|qa-notifications)\//;
    for (const file of new Set(overrides.rewrites.map((w) => w.file).filter((f) => authPayments.test(f)))) {
      const { text } = applyRewrites(readFileSync(join(process.cwd(), file), 'utf8'), overrides.rewrites.filter((w) => w.file === file));
      expect(text, file).not.toMatch(/process\.env\.STRIPE_WEBHOOK_SECRET|@latest|image: mailhog\/mailhog\n/);
    }
  });

  it('points no rewritten file at a skill the packs leave out', () => {
    for (const file of new Set(overrides.rewrites.map((w) => w.file))) {
      const { text } = applyRewrites(readFileSync(join(process.cwd(), file), 'utf8'), overrides.rewrites.filter((w) => w.file === file));
      for (const name of [...Object.keys(overrides.excludeSkills), ...Object.keys(overrides.excludeAgents ?? {})]) expect(text, `${file} names ${name}`).not.toContain(`\`${name}\``);
    }
  });
});
