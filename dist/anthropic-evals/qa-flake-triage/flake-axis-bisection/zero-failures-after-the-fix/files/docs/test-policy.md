# E2E test policy (excerpt)

## Quarantine

- A test that fails intermittently on main moves to the `quarantine` project,
  which runs in a non-blocking CI job (`e2e-quarantine`).
- **Exit criterion:** a quarantined test may return to the blocking suite once
  its failure rate is below 1 in 100 runs (1%).
- The owner of the quarantine ticket signs off the exit.
