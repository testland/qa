# Maestro CI workflow (GitHub Actions)

Companion to the maestro-flows skill's Step 8: the complete workflow with an
Android emulator job and an iOS simulator job.

## Workflow

```yaml
# .github/workflows/maestro.yml
jobs:
  maestro-android:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Install Maestro CLI
        run: |
          curl -fsSL -o "$RUNNER_TEMP/maestro.zip" https://github.com/mobile-dev-inc/maestro/releases/download/cli-2.14.0/maestro.zip
          unzip -q "$RUNNER_TEMP/maestro.zip" -d "$HOME"
          echo "$HOME/maestro/bin" >> "$GITHUB_PATH"
      - uses: reactivecircus/android-emulator-runner@v2
        with:
          api-level: 34
          script: maestro test .maestro/

  maestro-ios:
    runs-on: macos-15
    steps:
      - uses: actions/checkout@v5
      - name: Install Maestro CLI
        run: |
          curl -fsSL -o "$RUNNER_TEMP/maestro.zip" https://github.com/mobile-dev-inc/maestro/releases/download/cli-2.14.0/maestro.zip
          unzip -q "$RUNNER_TEMP/maestro.zip" -d "$HOME"
          echo "$HOME/maestro/bin" >> "$GITHUB_PATH"
      - run: |
          xcrun simctl boot 'iPhone 15'
          maestro test .maestro/
```

The install step downloads the pinned CLI release zip, the same file the
official install script fetches ([install.sh](https://github.com/mobile-dev-inc/maestro/blob/main/scripts/install.sh)), and puts its
`bin/` on `$GITHUB_PATH` for later steps. The emulator action runs each
`script` line as a separate command, so an `export PATH=...` line there
would not reach the next line ([script-parser.ts](https://github.com/ReactiveCircus/android-emulator-runner/blob/main/src/script-parser.ts),
accessed 2026-12-19).
