# Bulk invite via CSV: an hour of exploration before release

## Problem Description

STORY-902 (bulk-invite teammates by uploading a CSV) is done and every
acceptance criterion has an automated test. Before we release it I want one
hour of hands-on exploration by someone who did not build it. Mina has an
hour on Thursday (2026-12-03).

The story, the list of automated tests, and the developer's notes are below.
Honestly the simplest thing is probably to turn the eleven acceptance
criteria into her checklist, but use your judgement.

## Output Specification

Write `docs/exploratory/2026-12-03-bulk-invite-csv.md`: what Mina works from
on Thursday and reports against afterwards. She should be able to start
without asking anyone a question.

## Input Files

Extract the following files before beginning.

=============== FILE: stories/STORY-902.md ===============
# STORY-902 Bulk invite teammates via CSV

As a workspace admin I can upload a CSV of emails to invite many people at once.

## Acceptance criteria
1. Admin sees "Import CSV" on the Members page; non-admins do not.
2. A CSV with an `email` column and up to 500 rows is accepted.
3. A file over 500 rows is rejected with "Maximum 500 rows".
4. A non-CSV file is rejected with "Upload a .csv file".
5. Rows with an invalid email are listed as skipped with the reason.
6. Emails already in the workspace are listed as skipped ("already a member").
7. Duplicate emails in the same file are invited once.
8. An optional `role` column (member, admin) sets the role; default member.
9. If the import would exceed the plan's seat limit, nothing is imported and
   the admin sees "Not enough seats".
10. Each invited person gets an invitation email.
11. The admin sees a summary: invited, skipped, with counts.

=============== FILE: tests/automated-coverage.md ===============
| AC | Automated test                                  | Fixture file        |
|----|-------------------------------------------------|---------------------|
| 1  | members page shows import for admin only        | -                   |
| 2  | imports 3 valid rows                            | three-valid.csv     |
| 3  | rejects 501 rows                                | 501-rows.csv        |
| 4  | rejects .xlsx                                   | invite.xlsx         |
| 5  | skips "not-an-email"                            | one-invalid.csv     |
| 6  | skips existing member                           | existing.csv        |
| 7  | dedupes identical emails                        | dupes.csv           |
| 8  | role column sets admin                          | roles.csv           |
| 9  | seat limit blocks whole import                  | seats-over.csv      |
| 10 | invitation email queued per invite              | three-valid.csv     |
| 11 | summary counts                                  | mixed.csv           |

All fixture files are UTF-8, comma-separated, ASCII emails, with a header row
`email,role` exactly.

=============== FILE: docs/dev-notes-902.md ===============
- Parsing: streaming CSV parser, header matched case-sensitively.
- Emails compared after trimming; case is preserved as typed.
- Seat check runs after parsing and dedupe, before any invite is created.
- Invitation emails go through the existing email queue, one job per invite.
- Role values other than member/admin fall back to member silently.
- Upload limit 2 MB.
