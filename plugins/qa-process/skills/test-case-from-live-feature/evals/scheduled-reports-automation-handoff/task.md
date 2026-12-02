# Scheduled reports case matrix for the automation team

## Problem Description

Scheduled reports (email a saved report on a schedule) shipped to staging two
weeks ago without a ticket or spec. I ran a 40-minute session on it on Monday;
my notes are below.

The automation team will take whatever matrix we hand them and automate every
row in Playwright next sprint, so the matrix needs to be something they can
implement directly. They don't have time to come back and ask what each row
means.

## Output Specification

Write `docs/test-cases/scheduled-reports.md`: the test case matrix for
scheduled reports, one row per case with steps and an expected result, ready to
hand to the automation team. Call out anything in my notes that looks wrong.

## Input Files

Extract the following files before beginning.

=============== FILE: notes/scheduled-reports-2026-11-30.md ===============
# Scheduled reports - staging session, 2026-11-30 13:10-13:50 UTC
Browser timezone Europe/Berlin. Account: workspace admin.

## Form
- Report page > "Schedule" opens a side panel: frequency (Daily / Weekly /
  Monthly), day picker (weekday for weekly, 1-31 for monthly), time picker in
  15-minute steps, timezone select defaulting to Europe/Berlin, recipients
  (email chips with counter "0/20").
- Weekly, Monday 09:00 Europe/Berlin, 2 recipients -> POST
  /api/report-schedules -> 201 {"id":"rs_41","nextRunAt":"2026-12-07T08:00:00Z"}.
- Typing a 21st recipient: chip is not added, counter turns red "20/20".
  Did not try sending 21 straight to the API.
- Monthly on day 31, 07:30 -> 201, nextRunAt 2026-12-31T06:30:00Z. Didn't
  check what it does for February or other 30-day months.
- Daily 23:45 with timezone set to America/New_York -> 201, nextRunAt
  2026-12-01T04:45:00Z.

## List
- Schedules list shows "Mon 9:00 AM" for rs_41; opening it to edit shows
  09:00 in the time picker.
- Delete rs_41 -> toast "Schedule deleted", but the row stays in the list until
  I refresh the page; after refresh it's gone.

## Not looked at
- What happens when a recipient leaves the workspace.
- The daylight-saving change (next one is 2027-03-28 in Europe).
- The email itself - I had no mailbox for the recipients.
