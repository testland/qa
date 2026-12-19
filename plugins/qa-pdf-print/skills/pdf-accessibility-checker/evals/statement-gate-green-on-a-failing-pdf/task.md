# Statement PDF accessibility gate has been green on a PDF that fails PDF/UA

## Problem Description

An external auditor ran November's customer statement through PAC and it fails
PDF/UA (`docs/auditor-findings.md`). That is a problem for us because the
statements have to meet PDF/UA under our public-sector contracts, and we have a
CI job for exactly this: the "Statement PDFs" workflow renders sample
statements and runs veraPDF on each one. It has been green every night,
including the night that built November's statement template.

One of the team re-ran veraPDF by hand on that sample with the same command the
workflow uses and saved the output to `ci/last-run/statement-2026-11.json`.

How we work: changes to the statement template (`templates/statement/`) and the
renderer (`scripts/render_samples.py` and `src/statements/`) go through pull
requests to `main`, and the real statements are rendered from `main` on the
first of each month.

I need this gate to actually stop a non-compliant statement from going out, and
whoever has to fix a failing PDF needs veraPDF's report for that file.

## Output Specification

- Fix `.github/workflows/statement-pdfs.yml`.
- Write `docs/pdf-gate.md`: why the job was green, what you changed, and what
  the gate does and does not prove.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/statement-pdfs.yml ===============
name: Statement PDFs

on:
  schedule:
    - cron: '30 3 * * *'
  workflow_dispatch:

jobs:
  pdf-ua:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'

      - name: Render sample statements
        run: |
          pip install -r requirements.txt
          python scripts/render_samples.py --out out/

      - name: Install veraPDF
        run: ./ci/install-verapdf.sh

      - name: PDF/UA-1 check
        run: |
          for pdf in out/*.pdf; do
            echo "Checking $pdf"
            verapdf --flavour ua1 --format json "$pdf" \
              | jq '.report.jobs[0].validationResult[0].details.failedRules == 0' > /dev/null || exit 1
          done

=============== FILE: ci/install-verapdf.sh ===============
#!/usr/bin/env bash
# Installs veraPDF 1.30 from the installer cached in the runner image and puts it on PATH.
set -euo pipefail
unzip -q /opt/cache/verapdf-greenfield-1.30.2-installer.zip -d "$RUNNER_TEMP"
"$RUNNER_TEMP"/verapdf-greenfield-1.30.2/verapdf-install ci/verapdf-auto-install.xml
echo "$HOME/verapdf" >> "$GITHUB_PATH"

=============== FILE: ci/last-run/statement-2026-11.json ===============
{
  "report": {
    "buildInformation": {
      "releaseDetails": [{ "id": "gui", "version": "1.30.2" }]
    },
    "jobs": [
      {
        "itemDetails": { "name": "out/statement-2026-11.pdf", "size": 184211 },
        "validationResult": [
          {
            "profileName": "PDF/UA-1 validation profile",
            "statement": "PDF file is not compliant with Validation Profile requirements.",
            "compliant": false,
            "details": {
              "passedRules": 103,
              "failedRules": 3,
              "passedChecks": 4182,
              "failedChecks": 21,
              "ruleSummaries": [
                { "specification": "ISO 14289-1:2014", "clause": "7.1", "testNumber": 3, "status": "failed", "failedChecks": 17,
                  "description": "Content shall be marked as Artifact or tagged as real content" },
                { "specification": "ISO 14289-1:2014", "clause": "7.3", "testNumber": 1, "status": "failed", "failedChecks": 3,
                  "description": "Figure tags shall include an alternative representation or replacement text" },
                { "specification": "ISO 14289-1:2014", "clause": "7.1", "testNumber": 10, "status": "failed", "failedChecks": 1,
                  "description": "The document catalog dictionary shall include a ViewerPreferences dictionary containing a DisplayDocTitle key, whose value shall be true" }
              ]
            }
          }
        ]
      }
    ]
  }
}

=============== FILE: ci/last-run/step-log.txt ===============
PDF/UA-1 check
  Checking out/statement-2026-10.pdf
  Checking out/statement-2026-11.pdf
  Checking out/statement-2026-12.pdf
  completed successfully in 41s

=============== FILE: docs/auditor-findings.md ===============
# Statement accessibility review - November 2026

Tool: PAC (PDF Accessibility Checker), plus manual review of reading order.

File: statement-2026-11.pdf
Result: fails PDF/UA

- Page content outside the tag tree (running header, page numbers, the
  "Account summary" box).
- Three charts tagged as figures with no alternate text.
- Document title not shown in the window title bar; the file name is shown
  instead.
- Manual: in the transactions table the reading order jumps from the first
  column of row 1 to the footer note before returning to the table.
