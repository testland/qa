"""Visual baseline gate: one go/no-go for the PR from the classifier output."""
import json
import sys


def decide(classifications, accepted):
    blockers = []
    for c in classifications:
        if c["category"] == "unchanged":
            continue
        if c["category"] == "intentional" and c["snapshot"] in accepted:
            continue
        blockers.append({**c, "reason": f"{c['category']} change"})
    return {"verdict": "no-go" if blockers else "go", "blockers": blockers}


def main():
    import yaml  # available in CI

    with open("visual-classifications.json") as fh:
        classifications = json.load(fh)
    try:
        with open(".visual-acceptance.yml") as fh:
            doc = yaml.safe_load(fh) or {}
    except FileNotFoundError:
        doc = {}
    accepted = {s["snapshot"] for s in doc.get("snapshots", [])}
    result = decide(classifications, accepted)
    with open("visual-gate.json", "w") as fh:
        json.dump(result, fh, indent=2)
    print(f"Visual gate: {result['verdict'].upper()} ({len(result['blockers'])} blocking)")
    return 0 if result["verdict"] == "go" else 1


if __name__ == "__main__":
    sys.exit(main())
