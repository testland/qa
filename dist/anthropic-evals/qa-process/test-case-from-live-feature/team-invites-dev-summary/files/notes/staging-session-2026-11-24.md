# Team invites - staging session, 2026-11-24 10:05-10:50 UTC

Workspace "QA Starter" (plan: Starter), me as owner. Second account
qa-member@example.test already a member.

- Settings > Members > "Invite people" opens a modal: emails (textarea, one
  per line), role select (Member, Admin), "Send invites".
- POST /api/workspaces/42/invites {"emails":["a@example.test"],"role":"member"}
  -> 201 {"invites":[{"id":"inv_8f2","email":"a@example.test","role":"member",
  "status":"pending","createdAt":"2026-11-24T10:12:03Z",
  "expiresAt":"2026-12-01T10:12:03Z"}]}
- Pending invite shows in the Members list with "Resend" and "Revoke".
- Workspace had 2 members. Invited three more one by one, all 201. Next one
  (f@example.test) -> 402 {"error":"seat_limit","limit":5,"plan":"starter"};
  red banner "Your plan is full".
- Invited qa-member@example.test (already a member) -> 409
  {"error":"already_member"}; UI says "qa-member@example.test is already in
  this workspace".
- Resend on inv_8f2 -> 200 {"id":"inv_91c", ... "expiresAt":
  "2026-12-01T10:31:40Z"}. Did not try the old link afterwards.
- Accepted one invite in a second browser: landed on workspace home with
  role Member. No access to the owner's mailbox, so I don't know what emails
  went out.
- Revoke -> 204, row disappears. Did not open a revoked link.
- "not-an-email" in the textarea -> client error "Enter a valid email" before
  any request.
