# Directory packs

The plugins in this repo are also published as <!-- count:packs -->18<!-- /count --> non-overlapping packs in
[testland/qa-skills](https://github.com/testland/qa-skills), the repo the
Claude plugin directory reads. That repo is generated: nobody edits it by hand.

| File | What it is |
| --- | --- |
| `packs.json` | The pack map: each pack's name, description, keywords, three example prompts and source plugins, plus the role recipes. Moving a plugin is a one-line change here. An optional `dataNote` adds a paragraph to the pack README's Data section saying what the commands in its skills contact when someone runs them (the directory's checklist asks the README to say what a plugin runs, sends or fetches). |
| `packs.lock.json` | Each pack's version, content hash and skill and agent list. Written by `make packs`; commit it. |
| `icon.png` | The listing icon, copied into every pack as `.claude-plugin/icon.png` and named by `icon` in its `plugin.json`. The directory requires it (ICON_MISSING): a square PNG of 512 to 2048 px, under 2 MB. It becomes the listing icon only on a pack's first save or submission, so a pack must never be saved without it, and changing it later changes nothing. |
| `banner.png` | The image at the top of the generated README, written to `.github/banner.png` in testland/qa-skills. |
| `directory-overrides.json` | Changes made to the pack copies only, for directory findings an organization that isn't Verified can't ship: `excludeSkills` and `excludeAgents` leave a skill or agent out of every pack (playwright-agents, whose setup steps add a local MCP server the pack doesn't declare; malicious-payload-bank and synthetic-pii-generator, and the db-snapshot-restore agent, after the security scan refused Test Data; secrets-rotation-runner and nuclei-dast after it refused Security; test-management-sync and currents-integration after it refused Test Review; the Stripe, gateway-sandbox, Okta, Auth0 and Twilio skills after it refused Auth and Payments), `excludeFiles` leaves one file out of every pack (gitleaks-scanning's TruffleHog reference), and `rewrites` replaces exact text in one source file's pack copy (install commands that download a script and run it, RUNTIME_FETCH_EXEC, now point to the tool's install page). testland/qa keeps the original text. `make packs` fails when a rewrite's `from` no longer matches, an excluded skill, agent or file no longer exists, a pack still names an excluded skill or agent or links to an excluded file, or an entry names a file no pack ships. |
| `scripts/ts/build-packs.ts` `contributing()` | The Contributing section of the generated README and its `CONTRIBUTING.md`. Both send issues, pull requests and security reports to testland/qa, since testland/qa-skills takes none. |
| `scripts/ts/build-packs.ts` `context7()` | The `context7.json` at the root of testland/qa-skills: the title, description and rules [Context7](https://context7.com/testland/qa-skills) shows coding agents, so they install the packs with `/plugin` instead of the tool installs quoted inside skills, plus the `url` and `public_key` that claim the library for its owner. Context7 reads it on its next refresh of the library. |
| `scripts/ts/build-packs.ts` `directoryFrontmatter()` | Cuts copied frontmatter to what the Claude directory accepts from an organization that isn't Verified: skills keep `name` and `description`, agents also keep `tools` and `model`. An agent's `skills` preload becomes a first body line naming the skills to load, and `Skill` is added to its tools. The qa sources keep their full frontmatter. |
| `scripts/ts/build-packs.ts` `markdownCopy()` | Ships a skill's non-Markdown file (a script, a YAML config) as `<file>.md` with the content in a code block, and points links at it: the directory refuses other file types from an organization that isn't Verified (LOCAL_CODE_FILE_TYPE). |
| `scripts/ts/build-packs.ts` `packReadme()` | A pack README has no images: the directory's automated review refused remote Skillland badges it can't check (AUTO_REFUSED). The root README, outside every pack, keeps its badges and banner. |

## Build

```bash
make packs          # writes build/packs/ (gitignored) and updates packs.lock.json
npm run packs:check # what CI runs: fails if the map or the lock is stale
```

Each pack copies its plugins' skill folders (without `evals/` and
`.tessl-plugin/`) and `agents/*.md`, rewrites relative links for the pack layout
(same pack: relative path; another pack: the testland.io page; outside
`plugins/`: the file on GitHub), and generates `plugin.json`, a README and the
root `marketplace.json`.

A pack's version moves only when its files change: minor when a skill or agent
is added or removed, patch for any other change. Unchanged packs keep their
version, so they don't start a new directory review.

## Rules

- Every plugin that owns skills or agents is in exactly one pack. A new plugin
  fails `packs:check` until it is added to `packs.json`.
- Skill and agent names are unique inside a pack.
- A pack stays under 512 files.
- A pack's files other than images stay under 500 KiB together, the most the
  directory accepts from an organization that isn't Verified. `make packs`
  prints each pack's size and fails past the limit: move a plugin to a pack
  with room, or start a new pack. A new pack is a new directory submission,
  so keep existing pack names; the directory follows each pack by its folder.
- A pack doesn't tell Claude or the user to add an MCP server, and doesn't show
  a command that downloads code and runs it (`curl ... | bash`, a downloaded
  installer). When a skill needs one, add an entry to
  `directory-overrides.json` instead of changing the skill in testland/qa.
- A pack passes the directory's security scan, an AI review of what a
  plugin runs, reads and sends (AUTO_REFUSED, no file named): no attack
  string that reads files or makes the server send requests (`/etc/passwd`,
  SSRF, path traversal) or drops a table, no agent that drops or dumps
  databases, no secret passed to a step that doesn't use it, no record mode
  that sends test traffic to a real upstream, and no generator of
  valid-looking national IDs or card numbers. Where an agent ran commands
  it didn't need, the pack copy has it give the user the command instead.
  An agent's description says only what its tools let it do (an agent
  without Bash writes files and prints commands; it doesn't "start" or
  "run" anything), agents don't edit CI workflows or build files, starter
  probes are harmless markup (no login-bypass SQL, no script payload), and
  examples pin what they install and stop only the process they started.
- A pack does nothing the directory lets only a person approve for an
  organization that isn't Verified ("signing in with a key or account,
  sending data elsewhere, fetching its instructions from a server, or running
  a little-known package"; AUTO_REFUSED on Security 1.1.2): no skill signs in
  to a cloud or SaaS account with the user's credentials (cloud CLIs that
  create or delete keys, `snyk auth`), reads a token from the user's machine
  (`$(cat token-file)`, `-Dsonar.token=$SONAR_TOKEN` on a command line),
  signs with the user's key or Sigstore identity (`cosign attest`,
  `vexctl attest --sign`), sends found secrets or the project's CVE list to
  a third party (TruffleHog live verification, per-CVE API lookups), or
  downloads the checks it runs from a server on each run (Nuclei template
  updates, Semgrep `--config auto`). No skill pushes test results to a
  test-management or analytics service with an API key (TestRail, Xray,
  Zephyr Scale, Currents; AUTO_REFUSED on Test Review 1.0.4) or has tests
  sign in to a vendor account (Stripe, Adyen, Braintree, PayPal, Okta, Auth0,
  Twilio; AUTO_REFUSED on Auth and Payments 1.0.2): tests run against local
  containers and fixed local test secrets. An agent's report template names
  other agents without a web link. No agent has WebFetch. Tokens live in CI
  secrets, and a pack whose commands do contact services says which in its
  `dataNote`. After Security 1.2.0, Web 1.3.2, Essentials and Leadership
  were refused again the same way, the rule covers every pack: no skill
  needs a vendor account to do its job (cloud browser grids, Percy,
  Chromatic, Cypress Cloud, Snyk, SonarQube, Gremlin, Langfuse, Soda Cloud,
  test-management sync, release publishing, extension-store signing), a
  shell example that reads a credential uses a placeholder such as
  `YOUR_API_TOKEN`, CI uploads coverage and reports as the run's own
  artifacts (no Codecov, no public Lighthouse storage), installs and images
  are pinned, and an agent's `Bash` patterns allow only the read-only
  subcommands it needs (`gh pr view`, `web-ext lint`, never `curl *`).
- No `@` after a space or at a line start is followed by an absolute, home,
  root, dot-name or `$` path (`@"C:\App.exe"`, `@"$f"`): Claude Code reads it
  as a file mention filled from the user's computer, which the directory's
  validator takes only from Verified organizations. `make packs` fails on one;
  rewrite it (a regular string, or `"@$f"` for curl).
- Every relative link to a Markdown file lands on a file of the same pack;
  `make packs` fails otherwise. Links inside a ```` ```markdown ```` fence (an
  agent's report template) are rewritten like prose.

## Load test

`packs/evals/<pack>/<case>/` holds trigger cases for `claude plugin eval`:
each prompt names a task, and its grader passes when Claude loads the expected
skill with the whole pack installed. They catch two failures that per-skill
evals miss: a description that doesn't lead with its trigger, and a pack whose
skill listing is over Claude Code's
[listing budget](https://code.claude.com/docs/en/skills.md), which drops
descriptions so Claude sees only the skill name.

```bash
scripts/packs-eval.sh testland-api 3   # builds the packs, runs each case 3 times
```

Write prompts that stand alone: the run starts in an empty directory, so a
prompt about "our repository" makes Claude look for code instead of a skill.

Case folders starting `r-` are a random sample, eight skills per pack picked
with the seed `testland-pilot-<pack>`, so every pack is measured the same way;
`p-` cases in `testland-web` cover Playwright, Cypress and Selenium. Run one
group with `claude plugin eval . --case 'r-*'` from `build/packs/<pack>` after
copying the cases in, as the script does. Results as skills loaded out of runs
(3 runs per case; ai counted after fixing one prompt that pointed at a missing
file). The 3 Nov column is after the trigger-first rewrite of eight weak
descriptions:

| Pack | 30 Oct 2026 | 3 Nov 2026 |
|---|---|---|
| api, web, unit-testing, ai, performance, manual-testing, leadership | 24 / 24 | not rerun |
| mobile-desktop | 23 / 24 | 24 / 24 |
| backend | 20 / 24 | 24 / 24 |
| security | 21 / 24 | 23 / 24 |
| essentials | 13 / 24 | 20 / 24 |

A miss with one turn and no tool call means Claude answered from its own
knowledge: the description needs a sharper trigger.

### Short prompts (`l-` cases)

`l-<skill>-<n>` cases in `testland-unit-testing` give every skill in the pack
three short prompts of the kind users type: a how-to question, a task with a
few lines of code, and a symptom that does not name the tool. A fourth prompt
(`-4`) was written after the descriptions were tuned and is the held-out check.
Run them with:

```bash
claude plugin eval . --case 'l-*' --runs 2   # from build/packs/testland-unit-testing
```

Results for the 19 skills that loaded in under half their runs on 10 Nov 2026:

| | Before | After the rewrite |
| --- | --- | --- |
| Prompts 1-3, first pass | 20 / 57 | 87 / 114 (2 runs) |
| Held-out prompt 4 | - | 26 / 38 (2 runs) |

No run loaded the wrong skill: every miss was Claude answering from its own
knowledge. Descriptions that load reliably open with "Use for any ... question
or task, including quick how-to questions" and name the symptoms users report.

`testland-web` and `testland-api` got the same three prompts per skill on
10 Nov 2026 (1 run): web loaded the expected skill in 87 of 111 runs, api in 84
of 117. The 17 skills under two of three were rewritten the same way:

| 17 weak skills | Before | After the rewrite |
| --- | --- | --- |
| Prompts 1-3 | 14 / 51 | 89 / 102 (2 runs) |
| Held-out prompt 4 | - | 16 / 34 (2 runs) |

Held-out misses are quick factual questions ("which Stripe card declines for
insufficient funds?") that Claude answers in one turn without a skill.

## Publishing

`.github/workflows/packs-sync.yml` runs on a published release (or by hand). It
rebuilds the packs and replaces the content of testland/qa-skills in one commit
named after the source commit. It needs the `QA_SKILLS_TOKEN` secret: a
fine-grained token with Contents read and write on testland/qa-skills only.
