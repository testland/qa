# Database change conventions

- One YAML file per release under `changelog/releases/`, named
  `<release>-<short-description>.yaml` (for example `2.8-create-returns.yaml`).
- Changeset ids are `<release>-<n>`; author is the owning team's handle.
- Every changeset has an explicit `rollback` block.
- Never edit a changeset that has shipped; add a new one.
