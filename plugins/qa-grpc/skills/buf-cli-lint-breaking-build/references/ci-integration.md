# buf CI integration

Gate `buf build`, `buf lint`, and `buf breaking` on every PR that touches
`.proto`, `buf.yaml`, or `buf.gen.yaml`. All three must pass before merge.

## GitHub Actions workflow (buf-action)

`bufbuild/buf-setup-action` is deprecated "in favor of the `buf-action`"
([buf-setup-action README](https://github.com/bufbuild/buf-setup-action/blob/main/README.md),
accessed 2026-12-19). `bufbuild/buf-action` installs buf and, on pull
requests, runs `build`, `lint`, `format` and `breaking`, comparing against
the base of the PR
([buf.build/docs/bsr/ci-cd/github-actions](https://buf.build/docs/bsr/ci-cd/github-actions/),
accessed 2026-12-19):

```yaml
# .github/workflows/proto-gate.yml
name: proto-gate
on:
  pull_request:
    paths:
      - "**/*.proto"
      - "buf.yaml"
      - "buf.gen.yaml"
permissions:
  contents: read
  pull-requests: write   # for the action's PR summary comment
jobs:
  buf:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: bufbuild/buf-action@v1
        with:
          push: false        # gate only; push and label archiving need a BSR token
          # format: false    # uncomment to keep to build + lint + breaking
          # input: proto     # set when buf.yaml lives in a subdirectory
```

Baseline: the action sets `breaking_against` to
`<repo clone URL>#format=git,commit=<pull_request.base.sha>` and appends
`,subdir=<input>` when `input` is set
([buf-action `src/inputs.ts`](https://github.com/bufbuild/buf-action/blob/main/src/inputs.ts),
accessed 2026-12-19), so no `fetch-depth` change is needed. The docs page
above lists a BSR `token` as needed for the push and label-archive steps;
add one too if the module depends on private BSR modules.

## Raw CLI in a workflow

Without the action, the baseline has to exist in the checkout. On a
`pull_request` run, `actions/checkout` checks out the PR merge commit as
`refs/remotes/pull/<n>/merge`, detached; with `fetch-depth: 0` it also
fetches `+refs/heads/*:refs/remotes/origin/*`
([actions/checkout `src/ref-helper.ts`](https://github.com/actions/checkout/blob/main/src/ref-helper.ts),
accessed 2026-12-19). There is no local `main` branch either way, and buf
clones a `.git` input by fetching the named branch from it
([bufbuild/buf `private/pkg/git/cloner.go`](https://github.com/bufbuild/buf/blob/main/private/pkg/git/cloner.go),
accessed 2026-12-19), so `.git#branch=main` fails with "couldn't find
remote ref main". Name the remote-tracking branch instead:

```yaml
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0   # creates refs/remotes/origin/main
      - uses: bufbuild/buf-action@v1
        with:
          setup_only: true # install buf only
      - run: buf build --error-format=github-actions
      - run: buf lint --error-format=github-actions
      - run: buf breaking --against ".git#branch=origin/main" --error-format=github-actions
```

For a module in a subdirectory, name it on the baseline side too
(`.git#branch=origin/main,subdir=services/ledger/proto`); without `subdir`
the baseline is the repository root, per the `subdir` option in
[buf.build/docs/reference/inputs](https://buf.build/docs/reference/inputs/)
(accessed 2026-12-19).

## Failure feedback on the PR

- `buf-action` posts a summary comment on the PR (`pr_comment`, on by
  default for PRs from the same repository).
- With the raw CLI, `--error-format=github-actions` turns each violation
  into a line annotation on the PR diff. When the gate fails, consult
  [versioning-strategy.md](versioning-strategy.md) for whether the change
  is genuinely required and how to make it safely (add new, deprecate old).
