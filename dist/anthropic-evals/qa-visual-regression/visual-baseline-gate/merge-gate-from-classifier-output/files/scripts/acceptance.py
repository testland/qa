"""Helpers for .visual-acceptance.yml (already parsed into a dict)."""


def accepted_snapshots(doc):
    """Return the set of snapshot names a reviewer accepted."""
    if not doc:
        return set()
    return {entry["snapshot"] for entry in doc.get("snapshots", []) if entry.get("snapshot")}
