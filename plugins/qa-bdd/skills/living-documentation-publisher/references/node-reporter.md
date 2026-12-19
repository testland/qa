# Node report renderer: multiple-cucumber-html-reporter

Contents:

- Install (4.x is ESM-only, Node 22+)
- Timestamped JSON for parallel shards
- Generate the report
- Options
- Sources

Renders Cucumber JSON into a stakeholder HTML report for any Cucumber-JS
project. Referenced from [living-documentation-publisher](../SKILL.md) Step 2.

## Install

Install the reporter as a dev dependency
([multiple-cucumber-html-reporter installation][mchr-install]):

```bash
npm install multiple-cucumber-html-reporter --save-dev
```

Version 4.x is ESM-only: its `package.json` sets `"type": "module"`, exports
only an `import` entry point and declares `engines.node >=22`
([npm package][mchr-npm], accessed 2026-12-19). Load it with `import`, not
`require`, and run it on Node 22 or later. From 4.2.0 it also ships an `mchr`
CLI that reads a `.multiple-cucumber-html-reporter.json` config file, so the
script below is optional ([README][mchr-readme], accessed 2026-12-19).

## Timestamped JSON for parallel shards

Use a timestamped filename when running parallel shards to avoid overwrite
([multiple-cucumber-html-reporter usage][mchr-usage]):

```bash
cucumber-js features/ \
  --format json:reports/cucumber-$(date +%s).json
```

## Generate the report

Create `scripts/generate-report.mjs` (the `.mjs` extension makes Node load it
as an ES module):

```javascript
import { generate } from "multiple-cucumber-html-reporter";

await generate({
  // required
  jsonDir: "./reports/",
  reportPath: "./docs/living-documentation/",

  // identification metadata shown in the report header
  metadata: {
    browser: { name: "chrome", version: "latest" },
    device: "CI runner",
    platform: { name: "linux", version: "22.04" }
  },

  // run info block: 4.x takes flat keys (projectName, release, testCycle,
  // buildNumber, environment, ciPipeline, or any custom key)
  customData: {
    projectName: "Checkout Service",
    release: process.env.RELEASE_TAG || "dev"
  },

  // display options
  reportName:      "Checkout Service - Living Documentation",
  pageTitle:       "Acceptance Criteria Status",
  displayDuration: true,
  durationInMS:    true
});
```

Run it after the test step ([multiple-cucumber-html-reporter usage][mchr-usage]):

```bash
npm test && node scripts/generate-report.mjs
```

## Options

Key options from the official docs ([multiple-cucumber-html-reporter options][mchr-opts]):

| Option | Type | Default | Purpose |
|---|---|---|---|
| `jsonDir` | String | required | Directory of Cucumber JSON files |
| `reportPath` | String | required | Output directory for the HTML report |
| `reportName` | String | | Title displayed in the UI |
| `pageTitle` | String | `"Multiple Cucumber HTML Reporter"` | HTML `<head>` title |
| `displayDuration` | Boolean | `false` | Show step/scenario timing |
| `durationInMS` | Boolean | `false` | Interpret step durations as ms not ns |
| `saveCollectedJSON` | Boolean | `false` | Keep merged JSON for debugging |
| `customStyle` | Path | | Append a CSS file for brand colours |
| `overrideStyle` | Path | | Replace all default CSS |

## Sources

- [mchr-install][mchr-install] - installation: npm/yarn/pnpm, CucumberJS version compatibility matrix.
- [mchr-usage][mchr-usage] - usage: `AfterFeatures` hook (CucumberJS 2.x) vs. separate post-test script (3.x+), timestamped JSON filenames.
- [mchr-opts][mchr-opts] - options: `jsonDir`, `reportPath`, `reportName`, `pageTitle`, `displayDuration`, `durationInMS`, `saveCollectedJSON`, `customStyle`, `overrideStyle` full option table.
- [mchr-npm][mchr-npm] - npm package 4.7.1 (accessed 2026-12-19): `"type": "module"`, `import`-only `exports`, `engines.node >=22`, `mchr` bin, and the flat `CustomData` type in `dist/types.d.ts`.
- [mchr-readme][mchr-readme] - README (accessed 2026-12-19): `import { generate }` programmatic API and the `mchr` CLI (since 4.2.0).

[mchr-install]: https://multiple-cucumber-html-reporter.vercel.app/docs/installation
[mchr-usage]: https://multiple-cucumber-html-reporter.vercel.app/docs/usage
[mchr-opts]: https://multiple-cucumber-html-reporter.vercel.app/docs/options
[mchr-npm]: https://www.npmjs.com/package/multiple-cucumber-html-reporter
[mchr-readme]: https://github.com/WasiqB/multiple-cucumber-html-reporter#readme
