# INC-2231: blank names on web and iOS profile screens

- Trigger: PR #2214 renamed `Profile.display_name` (field 2) to `full_name`.
- `buf breaking` on the PR: passed.
- Go services, the BFF and the admin tool: fine (regenerated in the PR).
- Web account page and iOS profile screen: name rendered empty; PATCH
  requests from the old web bundle silently stopped updating the name.
- Mitigation: rollback of the deploy. The rename will be redone once the
  gate can tell us what it breaks.
- Action item: fix the proto gate (owner: platform).
