# Incident 2291 - white-on-white "Place order" button

PR 2291 by `cart-wright`, merged 2026-12-11 17:20 by `cart-wright`.

Gate output on the last run of the PR:

    Visual gate: GO
    intentional + accepted: checkout-desktop-1280, checkout-mobile-375

PR reviews (`gh pr view 2291 --json reviews`):

    [{"author": {"login": "pixel-otter"}, "state": "APPROVED",
      "submittedAt": "2026-12-11T15:58:12Z",
      "body": "Code looks fine. Didn't open the screenshots, will trust the gate."}]

Commits on the PR branch that touched the acceptance file
(`git log --format='%h %an <%ae> %ad %s' origin/main..pr-2291 -- .visual-acceptance.yml`):

    7c1e9a2 cart-wright <40211873+cart-wright@users.noreply.github.com> Thu Dec 11 16:05:31 2026 add visual acceptance (approved by pixel-otter)

Classifier output for the PR: both checkout snapshots `intentional`, no other
changed snapshots.
