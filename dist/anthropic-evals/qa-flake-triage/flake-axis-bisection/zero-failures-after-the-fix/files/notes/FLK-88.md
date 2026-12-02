# FLK-88 search > filters persist after reload (@quarantine)

- 2026-11-03 quarantined. Measured before quarantine, retries off, CI image:
  5 failed / 40 runs.
- 2026-11-28 PR #2340 merged (fixed 2s sleep -> expect(...).toHaveText).
- 2026-11-30 verification: e2e-quarantine triggered 20x on main @ 91be0d2,
  20/20 green. See verification/runs.csv.
- Proposed: drop the @quarantine tag, close ticket.
