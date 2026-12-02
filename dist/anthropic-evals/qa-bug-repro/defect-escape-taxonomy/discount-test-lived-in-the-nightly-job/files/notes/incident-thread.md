[Fri 08:10Z] Support: first ticket, customer charged 486 for a 600 order.
[Fri 09:02Z] Lead: confirmed, tier discount applied twice on orders >= 500.
             ~1,150 orders affected so far, finance estimate 61k EUR.
[Fri 09:40Z] Lead: QA should have had a unit test for tier + promo stacking.
             Dana, can you add one to test/unit so we can close this out?
[Fri 10:15Z] Dev: fwiw the contract tests were moved to the nightly back in
             August by Marco, they were slowing PRs down.
[Fri 10:20Z] Dev: and the nightly contract job went red the night 9b2d7f3
             merged. It posts to #ci-nightly, which nobody really reads.
[Sat 16:30Z] Lead: e41c09a deployed, totals correct again.
