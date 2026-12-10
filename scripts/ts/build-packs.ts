#!/usr/bin/env tsx
// Builds the directory packs from packs/packs.json: one Claude plugin per pack,
// plus a root marketplace.json and README, written to build/packs/ (or --out).
// The release workflow pushes that folder to testland/qa-skills; nobody edits
// the packs repo by hand.
//
// Each pack copies its source plugins' skill folders (without evals/ and
// .tessl-plugin/) and agents/*.md. Relative links are rewritten for the new
// layout: a target inside the same pack keeps a relative path, a target in
// another pack or outside the copied files points at its testland.io page, and
// anything outside plugins/ points at the file on GitHub.
//
// Frontmatter is cut to what the Claude directory accepts from an organization
// that isn't Verified (refusal code LOCAL_CODE_FRONTMATTER_KEY): a skill keeps
// `name` and `description`; an agent also keeps `tools` and `model`, and its
// `skills` preload becomes a first body line telling it which skills to load,
// with `Skill` added to its tools. A skill's non-Markdown file (a script, a YAML
// config) ships as `<file>.md` with its content in a code block (refusal code
// LOCAL_CODE_FILE_TYPE). The only image in a pack is its required listing icon:
// the README has no badges (AUTO_REFUSED for remote images the automated review
// can't check). A pack's files other than the icon stay under 500 KiB together,
// the most the directory accepts from an organization that isn't Verified.
//
// packs/directory-overrides.json lists the other changes the directory needs
// from such an organization, made to the pack copies only: skills and agents
// left out of every pack (excludeSkills, excludeAgents), single files such as a
// skill reference left out of every pack (excludeFiles), and exact text of a
// source file replaced in its pack copy (rewrites), such as an install command
// that downloads and runs a script (refusal code RUNTIME_FETCH_EXEC). The build
// fails when a rewrite no longer matches its file, an excluded skill, agent or
// file no longer exists, a pack still names an excluded skill or agent in
// backticks, or a pack file still links to an excluded file.
//
// A pack definition can carry a `dataNote`: what the commands in its skills
// contact when someone runs them, added to the README's Data section (the
// directory's checklist asks the README to say what a plugin runs, sends or
// fetches).
//
// Pack versions live in packs/packs.lock.json with a hash of each pack's files.
// A pack's version moves only when its files change: minor when a skill or
// agent is added or removed, patch otherwise.
//
//   npm run packs           build, then update packs/packs.lock.json
//   npm run packs:check     build to a temp dir; exit 1 if the map or the lock is stale

import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseFrontmatter, str } from './lib/frontmatter.ts';
import { byCodepoint, dirNames, exists, fileNames, slash } from './lib/repo.ts';

const ROOT = process.cwd();
const MAP_PATH = join(ROOT, 'packs', 'packs.json');
const LOCK_PATH = join(ROOT, 'packs', 'packs.lock.json');
const BANNER_PATH = join(ROOT, 'packs', 'banner.png'); // the image at the top of the generated README
// The directory listing icon: required (refusal code ICON_MISSING), a square PNG of
// 512 to 2048 px under 2 MB. It becomes the listing icon only on a plugin's first
// save or submission, so changing it later changes nothing.
const ICON_PATH = join(ROOT, 'packs', 'icon.png');
const ICON_DEST = '.claude-plugin/icon.png';
const OVERRIDES_PATH = join(ROOT, 'packs', 'directory-overrides.json');
const SITE = 'https://testland.io';
const MAX_PACK_FILES = 512;
// The directory accepts a plugin whose files other than images hold more than
// 500 KiB together only from a Verified organization; Testland isn't one.
const MAX_PACK_TEXT_BYTES = 500 * 1024;
const IMAGE = /\.(png|jpe?g|gif|webp)$/i;

export interface PackDef {
  name: string;
  displayName: string;
  description: string;
  keywords: string[];
  examplePrompts: string[];
  plugins: string[];
  dataNote?: string; // what the skills' commands contact when run, for the README's Data section
}

export interface PackMap {
  repository: string;
  sourceRepository: string;
  homepage: string;
  packs: PackDef[];
  recipes: { role: string; packs: string[] }[];
}

export interface LockEntry {
  version: string;
  hash: string;
  skills: string[];
  agents: string[];
}

type Lock = Record<string, LockEntry>;

export interface Rewrite {
  file: string; // repo-relative source path
  reason: string;
  from: string; // exact text of the source file; every occurrence is replaced
  to: string;
}

export interface Overrides {
  excludeSkills: Record<string, string>; // skill name -> reason
  excludeAgents?: Record<string, string>; // agent name -> reason
  excludeFiles?: Record<string, string>; // repo-relative file path -> reason
  rewrites: Rewrite[];
}

interface PackFile {
  src: string; // repo-relative source path
  dest: string; // pack-relative destination path
}

interface BuiltPack {
  def: PackDef;
  files: Map<string, string>; // dest -> content
  skills: { name: string; plugin: string; description: string }[];
  agents: { name: string; plugin: string; description: string }[];
}

// ---------------------------------------------------------------- inputs

function walk(dir: string, rel = ''): string[] {
  const out: string[] = [];
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(dir, r));
    else if (e.isFile()) out.push(r);
  }
  return out;
}

const SKIP_DIRS = new Set(['evals', '.tessl-plugin']);

/** Plugins that own at least one skill or agent: the ones a pack must place. */
export function componentPlugins(root: string): string[] {
  return dirNames(join(root, 'plugins'))
    .filter((p) => {
      const skills = dirNames(join(root, 'plugins', p, 'skills')).some((s) => exists(join(root, 'plugins', p, 'skills', s, 'SKILL.md')));
      const agents = fileNames(join(root, 'plugins', p, 'agents')).some((f) => f.endsWith('.md'));
      return skills || agents;
    })
    .sort(byCodepoint);
}

/** Map problems: every component plugin in exactly one pack, no unknown plugins, valid recipes. */
export function checkMap(map: PackMap, plugins: string[]): string[] {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  const packNames = new Set<string>();
  for (const p of map.packs) {
    if (packNames.has(p.name)) problems.push(`pack ${p.name} is defined twice`);
    packNames.add(p.name);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.name)) problems.push(`pack name ${p.name} is not kebab-case`);
    if (p.examplePrompts.length !== 3) problems.push(`pack ${p.name} needs exactly 3 example prompts`);
    for (const plugin of p.plugins) {
      const prev = seen.get(plugin);
      if (prev) problems.push(`plugin ${plugin} is in both ${prev} and ${p.name}`);
      seen.set(plugin, p.name);
      if (!plugins.includes(plugin)) problems.push(`pack ${p.name} lists ${plugin}, which owns no skills or agents (or does not exist)`);
    }
  }
  for (const plugin of plugins) if (!seen.has(plugin)) problems.push(`plugin ${plugin} is in no pack; add it to packs/packs.json`);
  for (const r of map.recipes) for (const p of r.packs) if (!packNames.has(p)) problems.push(`recipe ${r.role} names unknown pack ${p}`);
  return problems;
}

function collect(root: string, def: PackDef, exclude: Set<string>, excludeAgents: Set<string> = new Set(), excludeFiles: Set<string> = new Set()): { files: PackFile[]; problems: string[]; skills: BuiltPack['skills']; agents: BuiltPack['agents'] } {
  const files: PackFile[] = [];
  const problems: string[] = [];
  const skills: BuiltPack['skills'] = [];
  const agents: BuiltPack['agents'] = [];
  const owner = new Map<string, string>();
  for (const plugin of def.plugins) {
    const pdir = join(root, 'plugins', plugin);
    for (const skill of dirNames(join(pdir, 'skills')).sort(byCodepoint)) {
      const sdir = join(pdir, 'skills', skill);
      if (!exists(join(sdir, 'SKILL.md')) || exclude.has(skill)) continue;
      const prev = owner.get(`skill:${skill}`);
      if (prev) problems.push(`${def.name}: skill ${skill} comes from both ${prev} and ${plugin}`);
      owner.set(`skill:${skill}`, plugin);
      skills.push({ name: skill, plugin, description: str(parseFrontmatter(join(sdir, 'SKILL.md')), 'description') });
      for (const rel of walk(sdir)) {
        if (SKIP_DIRS.has(rel.split('/')[0]!)) continue;
        if (excludeFiles.has(`plugins/${plugin}/skills/${skill}/${rel}`)) continue;
        const dest = `skills/${skill}/${rel}`;
        files.push({ src: `plugins/${plugin}/skills/${skill}/${rel}`, dest: rel.endsWith('.md') ? dest : `${dest}.md` });
      }
    }
    for (const f of fileNames(join(pdir, 'agents')).filter((x) => x.endsWith('.md')).sort(byCodepoint)) {
      const agent = f.slice(0, -3);
      if (excludeAgents.has(agent)) continue;
      const prev = owner.get(`agent:${agent}`);
      if (prev) problems.push(`${def.name}: agent ${agent} comes from both ${prev} and ${plugin}`);
      owner.set(`agent:${agent}`, plugin);
      agents.push({ name: agent, plugin, description: str(parseFrontmatter(join(pdir, 'agents', f)), 'description') });
      files.push({ src: `plugins/${plugin}/agents/${f}`, dest: `agents/${f}` });
    }
  }
  return { files, problems, skills, agents };
}

// ---------------------------------------------------------------- links

/** The testland.io page for a repo path under plugins/, or null. */
export function sitePage(repoPath: string): string | null {
  const m = /^plugins\/([^/]+)(?:\/(skills|agents)\/([^/]+))?/.exec(repoPath);
  if (!m) return null;
  const [, plugin, kind, name] = m;
  if (kind === 'skills' && name) return `${SITE}/plugins/${plugin}/skills/${name}`;
  if (kind === 'agents' && name) return `${SITE}/plugins/${plugin}/agents/${name.replace(/\.md$/, '')}`;
  return `${SITE}/plugins/${plugin}`;
}

const SKILL_KEYS = new Set(['name', 'description']);
const AGENT_KEYS = new Set(['name', 'description', 'tools', 'model']);

/**
 * Cuts a copied SKILL.md or agent file's frontmatter to the keys the directory
 * accepts (see the header). `skillPack` maps a skill name to the pack that ships
 * it, so an agent's preloaded skills get their plugin-qualified names.
 */
export function directoryFrontmatter(text: string, dest: string, skillPack: Map<string, string>): string {
  const isSkill = /^skills\/[^/]+\/SKILL\.md$/.test(dest);
  const isAgent = /^agents\/[^/]+\.md$/.test(dest);
  if (!isSkill && !isAgent) return text;
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!m) return text;
  const fields: { key: string; lines: string[] }[] = [];
  for (const line of m[1]!.split(/\r?\n/)) {
    const k = /^([A-Za-z0-9_-]+):/.exec(line);
    if (k) fields.push({ key: k[1]!, lines: [line] });
    else if (fields.length) fields[fields.length - 1]!.lines.push(line);
  }
  const keep = isSkill ? SKILL_KEYS : AGENT_KEYS;
  const preload: string[] = [];
  if (isAgent) {
    const skills = fields.find((f) => f.key === 'skills');
    for (const l of skills?.lines ?? []) {
      const inline = /^skills:\s*\[(.*)\]\s*$/.exec(l);
      if (inline) preload.push(...inline[1]!.split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean));
      const item = /^\s*-\s*["']?([^"'\s]+)["']?\s*$/.exec(l);
      if (item) preload.push(item[1]!);
    }
  }
  const kept = fields.filter((f) => keep.has(f.key));
  if (preload.length) {
    const tools = kept.find((f) => f.key === 'tools');
    if (tools && tools.lines.length === 1 && !/\bSkill\b/.test(tools.lines[0]!)) {
      tools.lines[0] = tools.lines[0]!.replace(/^tools:\s*(["']?)(.*?)\1\s*$/, (_m, q: string, v: string) => `tools: ${q}${v}, Skill${q}`);
    }
  }
  const front = kept.flatMap((f) => f.lines).join('\n');
  let body = text.slice(m[0].length).replace(/^(\r?\n)+/, '');
  if (preload.length) {
    const names = preload.map((n) => {
      const pack = skillPack.get(n);
      return pack ? `\`${pack}:${n}\`` : `\`${n}\``;
    });
    body = `Before you start, load ${names.length === 1 ? 'this skill' : 'these skills'} with the Skill tool: ${names.join(', ')}.\n\n${body}`;
  }
  return `---\n${front}\n---\n\n${body}`;
}

const FENCE_LANG: Record<string, string> = { py: 'python', sh: 'bash', bash: 'bash', js: 'javascript', mjs: 'javascript', ts: 'typescript', json: 'json', yml: 'yaml', yaml: 'yaml', toml: 'toml', sql: 'sql', xml: 'xml' };

/**
 * A skill's non-Markdown file (a script, a YAML config) as Markdown: the directory
 * accepts only allowed file types from an organization that isn't Verified (refusal
 * code LOCAL_CODE_FILE_TYPE), so the pack ships `<file>.md` with the content in a
 * code block, and links to the file are rewritten to it.
 */
export function markdownCopy(text: string, rel: string): string {
  const ext = /\.([^./]+)$/.exec(rel)?.[1]?.toLowerCase() ?? '';
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  const fence = '`'.repeat(longest + 1);
  return [
    `# ${rel}`,
    '',
    `This skill's \`${rel}\`, kept as Markdown in this pack. Write the code block below to \`${rel}\` before you run a command that uses it.`,
    '',
    `${fence}${FENCE_LANG[ext] ?? 'text'}`,
    text.replace(/\n$/, ''),
    fence,
    '',
  ].join('\n');
}

/**
 * Applies the rewrites for one source file to its pack copy, in order. Every
 * occurrence of a rewrite's `from` is replaced. Returns the rewrites that
 * matched nothing.
 */
export function applyRewrites(text: string, rewrites: Rewrite[]): { text: string; unmatched: Rewrite[] } {
  const unmatched: Rewrite[] = [];
  for (const r of rewrites) {
    const parts = text.split(r.from);
    if (parts.length === 1) unmatched.push(r);
    else text = parts.join(r.to);
  }
  return { text, unmatched };
}

/** Rewrites one relative link target found in `src` (copied to `dest` in `pack`). */
export function rewriteTarget(
  target: string,
  src: string,
  dest: string,
  pack: string,
  where: Map<string, { pack: string; dest: string }>,
  sourceRepo: string,
  fileExists: (repoPath: string) => boolean,
): string {
  if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return target;
  const cut = target.search(/[#?]/);
  const path = cut === -1 ? target : target.slice(0, cut);
  const suffix = cut === -1 ? '' : target.slice(cut);
  if (!path) return target;
  const resolved = posix.normalize(posix.join(posix.dirname(src), path)).replace(/\/$/, '');
  if (resolved.startsWith('..')) return target;
  const hit = where.get(resolved);
  if (hit && hit.pack === pack) {
    const rel = posix.relative(posix.dirname(dest), hit.dest) || posix.basename(hit.dest);
    return rel + suffix;
  }
  if (resolved.startsWith('plugins/')) {
    const page = sitePage(resolved);
    if (page && (hit || fileExists(resolved))) return page;
    return target;
  }
  return fileExists(resolved) ? `${sourceRepo}/blob/main/${resolved}${suffix}` : target;
}

/**
 * An `@` after a space or at a line start that Claude Code could read as a file mention
 * pointing outside the project: an absolute, home, root, dot-name or `$` path.
 */
export const OUTSIDE_MENTION = /(^|\s)@["']?([A-Za-z]:[\\/]|~|\/|\.|\$)/;

/**
 * Applies rewriteTarget to inline links and reference definitions outside code
 * fences. A ```markdown fence (an agent's report template) is prose, so its
 * links are rewritten too.
 */
export function rewriteLinks(text: string, rewrite: (target: string) => string): string {
  let fence: string | null = null;
  let prose = false;
  return text
    .split('\n')
    .map((line) => {
      const f = /^\s*(`{3,}|~{3,})\s*([^\s`]*)/.exec(line);
      if (f) {
        // CommonMark: a fence closes on a bare run of the same character, at least as long.
        if (fence === null) {
          fence = f[1]!;
          prose = /^(markdown|md)$/i.test(f[2] ?? '');
        } else if (f[1]![0] === fence[0] && f[1]!.length >= fence.length && !f[2]) fence = null;
        return line;
      }
      if (fence !== null && !prose) return line;
      line = line.replace(/^(\s*\[[^\]]+\]:\s*)(\S+)/, (_m, pre: string, t: string) => pre + rewrite(t));
      return line.replace(/\]\(([^)\s]+)(\s+"[^"]*")?\)/g, (_m, t: string, title: string | undefined) => `](${rewrite(t)}${title ?? ''})`);
    })
    .join('\n');
}

/**
 * The relative link targets in `text` (a copy of repo file `src`) that resolve to
 * one of `paths`, repo-relative. Used to find links to a file the packs leave out.
 */
export function linksTo(text: string, src: string, paths: Set<string>): string[] {
  const hits: string[] = [];
  rewriteLinks(text, (t) => {
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(t)) return t;
    const path = t.replace(/[#?].*$/, '');
    if (path && paths.has(posix.normalize(posix.join(posix.dirname(src), path)))) hits.push(t);
    return t;
  });
  return hits;
}

// ---------------------------------------------------------------- output

const firstSentence = (s: string, max = 160): string => {
  const one = s.replace(/\s+/g, ' ').trim();
  const cut = one.search(/\.(\s|$)/);
  const sentence = cut === -1 ? one : one.slice(0, cut + 1);
  return sentence.length <= max ? sentence : `${sentence.slice(0, max - 1).trimEnd()}…`;
};

const cell = (s: string) => s.replace(/\|/g, '\\|');

// Skillland (skillland.io) scores every skill of the source repository; the root README's
// badge points at the source repository's entry.
function skilllandBadge(src: string): string {
  return `[![Skillland score](https://skillland.io/badge/${src})](https://skillland.io/skills/${src})`;
}

function packReadme(map: PackMap, built: BuiltPack): string {
  const { def } = built;
  const recipes = map.recipes.filter((r) => r.packs.includes(def.name));
  const lines = [
    `# ${def.displayName}`,
    '',
    def.description,
    '',
    `${built.skills.length} skills and ${built.agents.length} agents, part of [Testland](${map.homepage}).`,
    '',
    '## Install',
    '',
    'Claude Code:',
    '',
    '```text',
    `/plugin marketplace add ${map.repository.replace('https://github.com/', '')}`,
    `/plugin install ${def.name}@testland-qa-skills`,
    '```',
    '',
    `Claude apps: add the marketplace \`${map.repository.replace('https://github.com/', '')}\` under Customize > Plugins, then install ${def.displayName}.`,
    '',
    '## Try it',
    '',
    ...def.examplePrompts.map((p) => `- "${p}"`),
    '',
  ];
  if (recipes.length) {
    lines.push('## Role recipes that use this pack', '', '| Role | Packs |', '| --- | --- |');
    for (const r of recipes) lines.push(`| ${r.role} | ${r.packs.join(' + ')} |`);
    lines.push('');
  }
  // No images in a pack README: the directory's automated review refuses images it
  // can't check, such as remote badges (finding AUTO_REFUSED), so Skillland badges
  // stay in the root README, which is outside every pack.
  lines.push('## Skills', '', '| Skill | What it does |', '| --- | --- |');
  for (const s of built.skills) lines.push(`| [${s.name}](skills/${s.name}/SKILL.md) | ${cell(firstSentence(s.description))} |`);
  lines.push('');
  if (built.agents.length) {
    lines.push('## Agents', '', '| Agent | What it does |', '| --- | --- |');
    for (const a of built.agents) lines.push(`| [${a.name}](agents/${a.name}.md) | ${cell(firstSentence(a.description))} |`);
    lines.push('');
  }
  lines.push(
    '## Data',
    '',
    'The pack is instructions only: Markdown skills and agents with example code. Installing it runs nothing and sends nothing anywhere; commands in the skills run only when you or Claude run them in your project.',
    '',
    ...(def.dataNote ? [def.dataNote, ''] : []),
    '## Source',
    '',
    `Generated from [${map.sourceRepository.replace('https://github.com/', '')}](${map.sourceRepository}) (plugins: ${def.plugins.join(', ')}). Report issues and send changes there. MIT licensed.`,
    '',
  );
  return lines.join('\n');
}

function rootReadme(map: PackMap, built: BuiltPack[]): string {
  const src = map.sourceRepository.replace('https://github.com/', '');
  const lines = [
    `<img src=".github/banner.png" alt="Testland QA skills: ${built.length} non-overlapping packs for Claude" width="100%">`,
    '',
    '# Testland QA skills',
    '',
    [
      `[![license: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)`,
      `[![packs](https://img.shields.io/badge/packs-${built.length}-5fbfff.svg)](#packs)`,
      `[![skills](https://img.shields.io/badge/skills-${built.reduce((n, b) => n + b.skills.length, 0)}-5fbfff.svg)](#packs)`,
      `[![built from ${src}](https://img.shields.io/badge/built%20from-${src.replace('/', '%2F').replace(/-/g, '--')}-555.svg)](${map.sourceRepository})`,
      `[![testland.io](https://img.shields.io/badge/web-testland.io-5fbfff.svg)](https://testland.io/plugins)`,
      `[![Cloudback backup status](https://app.cloudback.it/badge/${map.repository.replace('https://github.com/', '')})](https://cloudback.it)`,
      skilllandBadge(src),
    ].join('\n'),
    '',
    `Skills and agents for software testing and quality engineering, packaged as ${built.length} Claude plugins. Each skill is in exactly one pack, so installing several packs never loads a skill twice.`,
    '',
    `This repository is generated from [${src}](${map.sourceRepository}) on every release. Please star it there, and see [Contributing](#contributing) to report a problem or change a skill.`,
    '',
    '## Install',
    '',
    '```text',
    `/plugin marketplace add ${map.repository.replace('https://github.com/', '')}`,
    '/plugin install testland-essentials@testland-qa-skills',
    '```',
    '',
    '## Packs',
    '',
    '| Pack | Skills | Agents | What it covers |',
    '| --- | --- | --- | --- |',
  ];
  for (const b of built) lines.push(`| [${b.def.displayName}](${b.def.name}/) | ${b.skills.length} | ${b.agents.length} | ${cell(b.def.description)} |`);
  lines.push('', '## Role recipes', '', '| Role | Packs |', '| --- | --- |');
  for (const r of map.recipes) lines.push(`| ${r.role} | ${r.packs.join(' + ')} |`);
  lines.push('', ...contributing(map.sourceRepository, 2), '', `More at [testland.io](${map.homepage}). MIT licensed.`, '');
  return lines.join('\n');
}

// How to report problems and send changes. This repository is generated and
// takes no issues or pull requests, so everything points to the source repo.
function contributing(source: string, level: number): string[] {
  const src = source.replace('https://github.com/', '');
  return [
    `${'#'.repeat(level)} Contributing`,
    '',
    `This repository is generated from [${src}](${source}) on every release, so it does not take issues or pull requests, and changes made here are overwritten. All work happens in ${src}:`,
    '',
    `- **Report a bug or ask for a skill:** [open an issue in ${src}](${source}/issues/new/choose).`,
    `- **Fix or improve a skill or agent:** edit it under \`plugins/<plugin>/\` in ${src} and open a pull request there. Each pack's README names the plugins it is built from, and [the contributing guide](${source}/blob/main/docs/CONTRIBUTING.md) explains the review every change goes through.`,
    `- **Report a security problem:** use [private vulnerability reporting in ${src}](${source}/security/advisories/new), not a public issue.`,
  ];
}

function marketplace(map: PackMap, built: BuiltPack[], versions: Map<string, string>): string {
  return `${JSON.stringify(
    {
      name: 'testland-qa-skills',
      owner: { name: 'Testland', url: `${map.homepage}/` },
      metadata: { description: 'Software testing and QA skills for Claude, in non-overlapping packs. Generated from testland/qa.' },
      plugins: built.map((b) => ({
        name: b.def.name,
        source: `./${b.def.name}`,
        description: b.def.description,
        version: versions.get(b.def.name),
      })),
    },
    null,
    2,
  )}\n`;
}

// Context7 indexes the commands inside skills, so the rules say how to install the packs themselves.
/** "Pack names: ..." rules, split so each stays within Context7's 255-character rule limit. */
function packNameRules(names: string[]): string[] {
  const groups: string[][] = [[]];
  for (const n of names) {
    const cur = groups[groups.length - 1]!;
    if (cur.length && `Pack names (9 of 9): ${[...cur, n].join(', ')}.`.length > 255) groups.push([n]);
    else cur.push(n);
  }
  return groups.length === 1
    ? [`Pack names: ${groups[0]!.join(', ')}.`]
    : groups.map((g, i) => `Pack names (${i + 1} of ${groups.length}): ${g.join(', ')}.`);
}

export function context7(map: PackMap, skills: number, agents: number): string {
  const repo = map.repository.replace('https://github.com/', '');
  return `${JSON.stringify(
    {
      $schema: 'https://context7.com/schema/context7.json',
      url: `https://context7.com/${repo}`, // with public_key: proves ownership of the library on Context7
      public_key: 'pk_dJjFnwYHn9sw4sY7ScCG8',
      projectTitle: 'Testland QA Skills',
      description: `Software testing and QA skills for Claude: ${skills} skills and ${agents} agents in ${map.packs.length} Claude Code plugins (packs), installed from the testland-qa-skills marketplace. Each skill covers one testing tool or technique; the install commands inside a skill set up that tool, not the packs.`,
      rules: [
        `To install the packs in Claude Code, run \`/plugin marketplace add ${repo}\`, then \`/plugin install <pack>@testland-qa-skills\` for each pack, e.g. \`/plugin install testland-essentials@testland-qa-skills\`.`,
        `In the Claude apps, add the marketplace ${repo} under Customize > Plugins, then install the packs you need.`,
        ...packNameRules(map.packs.map((p) => p.name)),
        'Each skill is in exactly one pack, so several packs can be installed together without loading a skill twice.',
        'Install commands inside a skill (npm install, pip install, brew install and similar) set up the tool that skill covers in your project. They are not needed to install the packs.',
      ],
    },
    null,
    2,
  )}\n`;
}

function manifest(map: PackMap, def: PackDef, version: string): string {
  return `${JSON.stringify(
    {
      name: def.name,
      displayName: def.displayName,
      version,
      description: def.description,
      author: { name: 'Testland', url: `${map.homepage}/` },
      homepage: map.homepage,
      repository: map.repository,
      license: 'MIT',
      keywords: def.keywords,
      icon: `./${ICON_DEST}`,
    },
    null,
    2,
  )}\n`;
}

// ---------------------------------------------------------------- versions

/** Bytes of a pack's files other than images: what the directory's 500 KiB limit counts. */
export function textBytes(files: Map<string, string>): number {
  let n = 0;
  for (const [dest, content] of files) if (!IMAGE.test(dest)) n += Buffer.byteLength(content, 'utf8');
  return n;
}

export function hashFiles(files: Map<string, string>): string {
  const h = createHash('sha256');
  for (const k of [...files.keys()].sort(byCodepoint)) h.update(`${k}\0${files.get(k)}\0`);
  return h.digest('hex');
}

export function nextVersion(prev: LockEntry | undefined, hash: string, skills: string[], agents: string[]): string {
  if (!prev) return '1.0.0';
  if (prev.hash === hash) return prev.version;
  const [maj, min, pat] = prev.version.split('.').map(Number) as [number, number, number];
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
  return same(prev.skills, skills) && same(prev.agents, agents) ? `${maj}.${min}.${pat + 1}` : `${maj}.${min + 1}.0`;
}

// ---------------------------------------------------------------- main

function main(): void {
  const check = process.argv.includes('--check');
  const outIdx = process.argv.indexOf('--out');
  const out = check ? mkdtempSync(join(tmpdir(), 'packs-')) : join(ROOT, outIdx === -1 ? 'build/packs' : process.argv[outIdx + 1]!);

  const map = JSON.parse(readFileSync(MAP_PATH, 'utf8')) as PackMap;
  const lock: Lock = exists(LOCK_PATH) ? (JSON.parse(readFileSync(LOCK_PATH, 'utf8')) as Lock) : {};
  const overrides: Overrides = exists(OVERRIDES_PATH)
    ? (JSON.parse(readFileSync(OVERRIDES_PATH, 'utf8')) as Overrides)
    : { excludeSkills: {}, rewrites: [] };
  const problems = checkMap(map, componentPlugins(ROOT));

  const exclude = new Set(Object.keys(overrides.excludeSkills ?? {}));
  const excludeAgents = new Set(Object.keys(overrides.excludeAgents ?? {}));
  const excludeFiles = new Set(Object.keys(overrides.excludeFiles ?? {}));
  for (const f of excludeFiles) if (!exists(join(ROOT, f))) problems.push(`directory-overrides.json excludes file ${f}, which doesn't exist; remove the entry`);
  const collected = map.packs.map((def) => ({ def, ...collect(ROOT, def, exclude, excludeAgents, excludeFiles) }));
  const allSkills = new Set(componentPlugins(ROOT).flatMap((p) => dirNames(join(ROOT, 'plugins', p, 'skills'))));
  for (const s of exclude) if (!allSkills.has(s)) problems.push(`directory-overrides.json excludes skill ${s}, which no plugin has; remove the entry`);
  const allAgents = new Set(componentPlugins(ROOT).flatMap((p) => fileNames(join(ROOT, 'plugins', p, 'agents')).filter((x) => x.endsWith('.md')).map((x) => x.slice(0, -3))));
  for (const a of excludeAgents) if (!allAgents.has(a)) problems.push(`directory-overrides.json excludes agent ${a}, which no plugin has; remove the entry`);
  const rewritesFor = new Map<string, Rewrite[]>();
  for (const r of overrides.rewrites ?? []) rewritesFor.set(r.file, [...(rewritesFor.get(r.file) ?? []), r]);
  const shipped = new Set<string>();
  // The pack README lists each skill's and agent's description, so it gets the same rewrites as the file's copy.
  for (const c of collected) {
    for (const sk of c.skills) {
      const rw = rewritesFor.get(`plugins/${sk.plugin}/skills/${sk.name}/SKILL.md`);
      if (rw) sk.description = applyRewrites(sk.description, rw).text;
    }
    for (const ag of c.agents) {
      const rw = rewritesFor.get(`plugins/${ag.plugin}/agents/${ag.name}.md`);
      if (rw) ag.description = applyRewrites(ag.description, rw).text;
    }
  }
  const where = new Map<string, { pack: string; dest: string }>();
  for (const c of collected) {
    problems.push(...c.problems);
    for (const f of c.files) where.set(f.src, { pack: c.def.name, dest: f.dest });
    // A skill folder or agents/ directory link resolves to the folder itself.
    for (const s of c.skills) where.set(`plugins/${s.plugin}/skills/${s.name}`, { pack: c.def.name, dest: `skills/${s.name}` });
  }
  const fileExists = (p: string) => exists(join(ROOT, p));
  const skillPack = new Map<string, string>();
  for (const c of collected) for (const s of c.skills) skillPack.set(s.name, c.def.name);

  const built: BuiltPack[] = collected.map((c) => {
    const files = new Map<string, string>();
    for (const f of c.files) {
      shipped.add(f.src);
      let raw = readFileSync(join(ROOT, f.src));
      const rw = rewritesFor.get(f.src);
      if (rw) {
        const res = applyRewrites(raw.toString('utf8'), rw);
        for (const r of res.unmatched) problems.push(`directory-overrides.json: a rewrite for ${f.src} no longer matches; update its "from"`);
        raw = Buffer.from(res.text, 'utf8');
      }
      // A skill or agent left out of the packs must not be named as one to use: point the text elsewhere with a rewrite.
      for (const name of [...exclude, ...excludeAgents]) if (raw.includes(`\`${name}\``)) problems.push(`${c.def.name}: ${f.src} names \`${name}\`, which the packs leave out; add a rewrite in directory-overrides.json`);
      if (f.src.endsWith('.md')) for (const t of linksTo(raw.toString('utf8'), f.src, excludeFiles)) problems.push(`${c.def.name}: ${f.src} links to ${t}, which the packs leave out; add a rewrite in directory-overrides.json`);
      if (f.src.endsWith('.md')) {
        const text = rewriteLinks(raw.toString('utf8'), (t) => rewriteTarget(t, f.src, f.dest, c.def.name, where, map.sourceRepository, fileExists));
        files.set(f.dest, directoryFrontmatter(text, f.dest, skillPack));
      } else if (raw.includes(0)) {
        problems.push(`${c.def.name}: ${f.src} is binary; a pack ships Markdown only`);
      } else {
        files.set(f.dest, markdownCopy(raw.toString('utf8'), f.dest.replace(/^skills\/[^/]+\//, '').replace(/\.md$/, '')));
      }
    }
    // Every relative link to a Markdown file must land on a file of the same pack. Inline code
    // and links to other files (report screenshots in an example) are left alone.
    for (const [dest, text] of files) {
      rewriteLinks(text.split('\n').map((l) => (/^\s*(```|~~~)/.test(l) ? l : l.replace(/`[^`]*`/g, ''))).join('\n'), (t) => {
        if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(t)) return t;
        const path = t.replace(/[#?].*$/, '');
        if (!path.endsWith('.md')) return t;
        const hit = posix.normalize(posix.join(posix.dirname(dest), path)).replace(/\/$/, '');
        if (!files.has(hit)) problems.push(`${c.def.name}: ${dest} links to ${t}, which the pack doesn't ship`);
        return t;
      });
    }
    // An `@` after a space or at a line start reads as a file mention. The directory takes one that
    // could point outside the project (absolute, home, dot-name or `$` path) only from Verified organizations.
    for (const [dest, text] of files) {
      text.split('\n').forEach((line, i) => {
        if (OUTSIDE_MENTION.test(line)) problems.push(`${c.def.name}: ${dest}:${i + 1} has a file mention that could point outside the project (${line.trim().slice(0, 60)}); add a rewrite in directory-overrides.json`);
      });
    }
    if (files.size + 2 > MAX_PACK_FILES) problems.push(`${c.def.name}: ${files.size + 2} files, over the ${MAX_PACK_FILES} limit`);
    return { def: c.def, files, skills: c.skills, agents: c.agents };
  });
  for (const file of rewritesFor.keys()) if (!shipped.has(file)) problems.push(`directory-overrides.json rewrites ${file}, which no pack ships; remove the entry`);

  const versions = new Map<string, string>();
  const textSize = new Map<string, number>();
  const newLock: Lock = {};
  for (const b of built) {
    b.files.set('README.md', packReadme(map, b));
    // Markdown only, besides the icon and the generated plugin.json: no other image or font
    // (AUTO_REFUSED), no script or config file (LOCAL_CODE_FILE_TYPE).
    for (const dest of b.files.keys()) if (!dest.endsWith('.md')) problems.push(`${b.def.name}: ${dest} is not Markdown; a pack ships Markdown only`);
    b.files.set(ICON_DEST, readFileSync(ICON_PATH).toString('latin1'));
    const hash = hashFiles(b.files);
    const skills = b.skills.map((s) => s.name);
    const agents = b.agents.map((a) => a.name);
    const version = nextVersion(lock[b.def.name], hash, skills, agents);
    versions.set(b.def.name, version);
    newLock[b.def.name] = { version, hash, skills, agents };
    const bytes = textBytes(b.files) + Buffer.byteLength(manifest(map, b.def, version));
    textSize.set(b.def.name, bytes);
    if (bytes > MAX_PACK_TEXT_BYTES) {
      problems.push(`${b.def.name}: ${(bytes / 1024).toFixed(1)} KiB of files other than images, over the directory's ${MAX_PACK_TEXT_BYTES / 1024} KiB; move a plugin to another pack in packs/packs.json`);
    }
  }

  if (problems.length) {
    console.error(`packs: ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  const lockText = `${JSON.stringify(newLock, null, 2)}\n`;
  if (check) {
    rmSync(out, { recursive: true, force: true });
    const current = exists(LOCK_PATH) ? readFileSync(LOCK_PATH, 'utf8') : '';
    if (current !== lockText) {
      const stale = built.filter((b) => lock[b.def.name]?.hash !== newLock[b.def.name]!.hash).map((b) => b.def.name);
      console.error(`packs: packs/packs.lock.json is out of date (${stale.join(', ') || 'pack list changed'}). Run \`make packs\` and commit the lock file.`);
      process.exit(1);
    }
    console.log(`packs: ${built.length} packs, lock up to date`);
    return;
  }

  rmSync(out, { recursive: true, force: true });
  const write = (rel: string, content: string, binary = false) => {
    const p = join(out, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, binary ? Buffer.from(content, 'latin1') : content);
  };
  for (const b of built) {
    for (const [dest, content] of b.files) write(`${b.def.name}/${dest}`, content, dest === ICON_DEST);
    write(`${b.def.name}/.claude-plugin/plugin.json`, manifest(map, b.def, versions.get(b.def.name)!));
  }
  write('.claude-plugin/marketplace.json', marketplace(map, built, versions));
  write('context7.json', context7(map, built.reduce((n, b) => n + b.skills.length, 0), built.reduce((n, b) => n + b.agents.length, 0)));
  write('README.md', rootReadme(map, built));
  write('.github/banner.png', readFileSync(BANNER_PATH).toString('latin1'), true);
  write('LICENSE', readFileSync(join(ROOT, 'LICENSE'), 'utf8'));
  write('CONTRIBUTING.md', [...contributing(map.sourceRepository, 1), ''].join('\n'));
  writeFileSync(LOCK_PATH, lockText);

  for (const b of built) {
    const changed = lock[b.def.name]?.version !== versions.get(b.def.name);
    console.log(`  ${b.def.name.padEnd(26)} ${versions.get(b.def.name)!.padEnd(8)} ${String(b.skills.length).padStart(3)} skills ${String(b.agents.length).padStart(2)} agents ${String(b.files.size + 1).padStart(4)} files ${(textSize.get(b.def.name)! / 1024).toFixed(0).padStart(4)} KiB${changed ? '  (new version)' : ''}`);
  }
  console.log(`packs: wrote ${slash(out.replace(`${ROOT}/`, ''))} and packs/packs.lock.json`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
