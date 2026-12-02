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
