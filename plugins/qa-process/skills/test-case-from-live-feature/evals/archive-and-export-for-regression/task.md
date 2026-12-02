# Test cases for bulk archive and CSV export before Monday's regression pass

## Problem Description

The PM wants test cases for two projects-list features by Friday so the
regression pass can start Monday: bulk archive and CSV export. Neither has a
ticket with acceptance criteria. I spent an hour on staging yesterday and wrote
down what I saw; the PM's message is also below.

## Output Specification

Write `docs/test-cases/projects-bulk-actions.md` with the test cases for the
regression pass, each with steps and an expected result, and whatever the PM
needs to know about either feature before Monday.

## Input Files

Extract the following files before beginning.

=============== FILE: notes/staging-2026-11-26.md ===============
# Projects list - staging, 2026-11-26, build 2026.11.25-3

Accounts: "owner" owns 60 projects in workspace Acme QA; "editor" is an
editor (not owner) on 12 of them and owns 1.

## Bulk archive (flag projects_bulk_archive = on)
- Row checkboxes plus "select all on page" (page size 25). Selecting shows a
  bar "N selected - Archive".
- Archive -> dialog "Archive N projects? Members lose edit access." -> Archive.
- POST /api/projects/archive {"ids":[...]} -> 200 {"archived":3}. Rows leave
  the Active list and show under the "Archived" filter with "Unarchive".
- Selected 51 across three pages and archived -> 422
  {"error":"max_batch","max":50}; toast "Couldn't archive projects".
- As editor, sent 3 ids (2 I don't own, 1 I own) -> 403
  {"error":"forbidden","ids":["p_19","p_22"]}. Nothing archived, including
  the one I own.
- Unarchive one -> 200, back in Active.
- Did not try: exactly 50; the same project archived from two sessions at
  once; what happens to scheduled syncs on an archived project.

## CSV export
- No "Export" entry in the toolbar or the row menu.
- GET /api/projects/export -> 404.
- Staging admin shows flag projects_csv_export = off; switching it on says
  "flag not registered in this build".

=============== FILE: notes/pm-message.md ===============
From: Hana (PM), 2026-11-26

Can QA have test cases for both bulk archive and CSV export by Friday? Then the
regression pass can start Monday.

Export should be easy: it exports all projects you can see, columns name,
owner, created, status. Up to 10k rows it downloads straight away; above that
we email a link. Eng says it lands next sprint.
