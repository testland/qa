---
name: buf-cli-lint-breaking-build
description: "Use for any question or task about the buf CLI, including adding buf to a CI workflow and reading a buf breaking or buf lint error: buf build, buf lint (STANDARD rules), buf breaking against a git or BSR baseline, buf format, and which rule category fits each consumer. Explains which changes break the wire or generated code and why. For a yes/no on one .proto diff, see protobuf-compat-checking."
---

# buf-cli-lint-breaking-build

## Overview

Wraps three buf CLI commands - `build`, `lint`, `breaking` - as the
proto-PR gate, per
[buf.build/docs/cli/quickstart/](https://buf.build/docs/cli/quickstart/).
The catalog of what counts as breaking and why lives in
[references/versioning-strategy.md](references/versioning-strategy.md)
(+ [references/buf-breaking-rules.md](references/buf-breaking-rules.md)).

## When to use

- Adding buf as the proto lint + breaking-change gate on a new
  repo.
- A PR changes `.proto` files - need to gate the merge.
- Investigating a `buf breaking` failure - what rule fired?
- Configuring buf for a monorepo with multiple proto modules.

## Authoring

### Install

Per buf docs, install via Homebrew, Go install, or release binary.
Version 1.32.0 or higher is required. Verify:

```bash
buf --version
# 1.32.0 or higher
```

### Configure `buf.yaml`

The v2 format per
[buf.build/docs/cli/quickstart/](https://buf.build/docs/cli/quickstart/):

```yaml
version: v2
modules:
  - path: proto
lint:
  use:
    - STANDARD
breaking:
  use:
    - FILE          # default; choose per references/versioning-strategy.md
```

`STANDARD` is the recommended lint rule set; it enforces
conventions like "Field name should be lower_snake_case" and
"Service name should be suffixed with Service".

The choice of `breaking.use` (FILE / PACKAGE / WIRE_JSON / WIRE)
follows the per-deployment-model logic in
[references/versioning-strategy.md](references/versioning-strategy.md).

### Configure `buf.gen.yaml` (codegen)

```yaml
version: v2
managed:
  enabled: true
plugins:
  - remote: buf.build/protocolbuffers/go
    out: gen
    opt: paths=source_relative
```

`managed: enabled: true` automatically sets file options without
hand-coding (e.g., `go_package`).

## Running

### Local validation pipeline

Three gates in order; each runs only if the one before it passed,
and all three must pass before merge:

1. `buf build` - the workspace compiles.
2. `buf lint` - the configured lint rules pass.
3. `buf breaking --against ".git#branch=main"` - nothing breaks
   against the local `main` branch (in CI, see the baseline note
   under CI integration).

```bash
buf build && buf lint && buf breaking --against ".git#branch=main"
```

### `buf build`

```bash
buf build
# Silent exit on success
```

Compiles every `.proto` in the workspace. Silent → success. Any
output → error. Equivalent to `protoc` compilation but reads
`buf.yaml` for paths.

### `buf lint`

```bash
buf lint
# Emits violations as: <file>:<line>:<col>:<msg>
```

Validates against the configured rule set. Common failures (rule
IDs per [buf.build/docs/lint/rules](https://buf.build/docs/lint/rules/),
accessed 2026-12-19):

| Failure | Rule | Fix |
|---|---|---|
| `Field name "userId" should be lower_snake_case` | `FIELD_LOWER_SNAKE_CASE` | Rename to `user_id` |
| `Service name "Users" should be suffixed with "Service"` | `SERVICE_SUFFIX` | Rename to `UsersService` |
| `Message name "user_data" should be PascalCase` | `MESSAGE_PASCAL_CASE` | Rename to `UserData` |
| `Enum value name "active" should be UPPER_SNAKE_CASE` | `ENUM_VALUE_UPPER_SNAKE_CASE` | Rename |

### `buf breaking`

```bash
buf breaking --against ".git#branch=main"
# Compares working tree against main branch
```

Baselines (per [buf docs](https://buf.build/docs/cli/quickstart/)):

| Baseline | Use |
|---|---|
| `".git#branch=main"` | Compare against the local `main` branch (a PR checkout has only `origin/main`; see CI integration) |
| `".git#tag=v1.0.0"` | Compare against a release tag |
| `".git#subdir=path/to/proto"` | Sub-directory baseline (monorepo) |
| `"path/to/image.bin"` | Pre-built `buf build` image file |
| `"buf.build/owner/module"` | Compare against published BSR image |

Output on violation (deleting field 2 under the default `FILE`
category, which fires `FIELD_NO_DELETE`):

```
proto/foo.proto:12:1:Previously present field "2" with name "old_name" on message "Foo" was deleted.
```

The text line carries the message only, not the rule ID; the rule
that fired is the `type` field of `--error-format=json` (see
below). Rules and their categories:
[buf breaking rules](https://buf.build/docs/breaking/rules).

## Parsing results

### CLI output (text, default)

Each violation: `<file>:<line>:<col>:<message>` (format per
[bufbuild/buf `bufanalysis`](https://github.com/bufbuild/buf/blob/main/private/bufpkg/bufanalysis/file_annotation.go)
and the [breaking quickstart](https://buf.build/docs/breaking/quickstart/),
accessed 2026-12-19).

Pipe to grep / awk for counts:

```bash
buf breaking --against ".git#branch=main" 2>&1 | tee buf-breaking.log
wc -l buf-breaking.log
```

### Machine-readable output

```bash
buf lint --error-format=json
# Emits one JSON object per line (no enclosing array):
# {"path":"...","start_line":3,"start_column":1,"end_line":3,"end_column":20,"type":"FIELD_LOWER_SNAKE_CASE","message":"..."}

buf breaking --against ".git#branch=main" --error-format=json
```

For consumption by a unified reporter: read it line by line (for
example `jq -c 'select(.type == "FIELD_NO_DELETE")'`). Field names
per `externalFileAnnotation` in
[bufbuild/buf `print.go`](https://github.com/bufbuild/buf/blob/main/private/bufpkg/bufanalysis/print.go)
(accessed 2026-12-19).

## CI integration

Gate `buf build` / `lint` / `breaking` on PRs that touch `.proto`,
`buf.yaml`, or `buf.gen.yaml`. Key gotcha: on a `pull_request` run,
`actions/checkout` checks out the PR merge commit detached and
creates no local `main` branch, even with `fetch-depth: 0` (which
adds only `origin/*` refs), so `.git#branch=main` fails with
"couldn't find remote ref main". Use `bufbuild/buf-action`, which
compares against the PR base itself, or `fetch-depth: 0` plus
`.git#branch=origin/main`. Full GitHub Actions workflow and the
baseline details:
[references/ci-integration.md](references/ci-integration.md).

## Anti-patterns

| Anti-pattern | Why it fails | Fix |
|---|---|---|
| Skipping `buf breaking` on PR | Subtle wire breakage merges; consumers crash at deploy time | Always gate; never `--ignore` blanket |
| Comparing against the PR itself (`HEAD`, the PR head ref, `github.head_ref`) | Self-baseline; no detection | Compare against `main` or the PR's base commit |
| `.git#branch=main` in a `pull_request` job | No local `main` exists in the checkout (with or without `fetch-depth: 0`) → buf errors | `bufbuild/buf-action`, or `fetch-depth: 0` + `.git#branch=origin/main` |
| `breaking.use: WIRE` for codegen consumers | Generated code break (rename) passes; consumer build fails | Use `FILE` or `PACKAGE` per references/versioning-strategy.md |
| Adding `--ignore` to suppress a real violation | Silent regression | Deprecate (`[deprecated = true]`) instead of deleting, as buf's rules page recommends; delete only in a planned breaking release |
| Lint set `MINIMAL` for new projects | Misses snake_case + service-suffix conventions early | Use `STANDARD` from day 1 |
| One `buf.yaml` per proto file | Doesn't compose; lint runs N times | One `buf.yaml` at module root |
| Inconsistent baselines (main vs tag) | Different reviewers see different verdicts | Pick one CI baseline; document |

## Limitations

- **Semantic vs wire breakage.** Per
  [references/versioning-strategy.md](references/versioning-strategy.md),
  buf detects binary/codegen breakage. Semantic meaning changes
  ("field now means net price, not gross") are undetectable.
- **No cross-service compatibility.** This is single-service
  schema lint. For service-to-service contract testing see
  `protobuf-compat-checking`.
- **BSR features require auth.** Remote plugins, registry pushes,
  and `buf.build/...` baselines need a BSR account.
- **JSON-name detection** (`FIELD_SAME_JSON_NAME`) is in FILE,
  PACKAGE and WIRE_JSON; among the wire categories it is in
  WIRE_JSON only, so WIRE does not see JSON name changes.
- **Doesn't generate code automatically.** `buf generate` is a
  separate step; this skill scopes to gating.

## References

- buf CLI quickstart:
  [buf.build/docs/cli/quickstart/](https://buf.build/docs/cli/quickstart/).
- buf breaking rules:
  [buf.build/docs/breaking/rules](https://buf.build/docs/breaking/rules)
  (rule categories, deprecate-instead-of-delete; accessed 2026-12-19).
- buf lint rules:
  [buf.build/docs/lint/rules](https://buf.build/docs/lint/rules/)
  (accessed 2026-12-19).
- buf output formats:
  [bufbuild/buf `bufanalysis/print.go`](https://github.com/bufbuild/buf/blob/main/private/bufpkg/bufanalysis/print.go)
  (accessed 2026-12-19).
- PR checkout refs:
  [actions/checkout `src/ref-helper.ts`](https://github.com/actions/checkout/blob/main/src/ref-helper.ts)
  and buf's git fetch of the named branch,
  [bufbuild/buf `private/pkg/git/cloner.go`](https://github.com/bufbuild/buf/blob/main/private/pkg/git/cloner.go)
  (accessed 2026-12-19).
- Versioning + breaking-change catalog:
  [references/versioning-strategy.md](references/versioning-strategy.md)
  (+ [references/buf-breaking-rules.md](references/buf-breaking-rules.md)).
- Status code vocabulary:
  `grpc-streaming-test-author` (references/status-codes.md).
- Sibling tools:
  `ghz-load`,
  `grpcurl-cli`,
  `grpc-mock`.
- Cross-service contract testing:
  `protobuf-compat-checking`.
