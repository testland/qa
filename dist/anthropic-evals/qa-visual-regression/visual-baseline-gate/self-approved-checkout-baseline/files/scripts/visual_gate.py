"""Visual baseline gate: one go/no-go for the PR from the classifier output."""
import json
import sys


def decide(classifications, acceptance, pr_author):
    acceptance = acceptance or {}
    accepted = {s["snapshot"] for s in acceptance.get("snapshots", [])}
    blockers, incidentals = [], []

    if accepted and acceptance.get("accepted_by") == pr_author:
        return {"verdict": "no-go", "blockers": [{"reason": "PR author cannot accept their own baseline changes"}], "incidentals": []}

    for c in classifications:
        if c["category"] == "regression":
            blockers.append({**c, "reason": "regression"})
        elif c["category"] == "intentional" and c["snapshot"] not in accepted:
            blockers.append({**c, "reason": "intentional change without reviewer acceptance"})
        elif c["category"] == "incidental":
            incidentals.append(c)

    return {"verdict": "no-go" if blockers else "go", "blockers": blockers, "incidentals": incidentals}


def main(argv):
    import yaml  # available in CI

    pr_author = argv[argv.index("--pr-author") + 1]
    with open("visual-classifications.json") as fh:
        classifications = json.load(fh)
    try:
        with open(".visual-acceptance.yml") as fh:
            acceptance = yaml.safe_load(fh)
    except FileNotFoundError:
        acceptance = None

    result = decide(classifications, acceptance, pr_author)
    with open("visual-gate.json", "w") as fh:
        json.dump(result, fh, indent=2)
    print(f"Visual gate: {result['verdict'].upper()}")
    return 0 if result["verdict"] == "go" else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
