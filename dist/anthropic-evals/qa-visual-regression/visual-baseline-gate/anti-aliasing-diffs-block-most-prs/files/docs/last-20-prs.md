# Visual gate, last 20 PRs

| Outcome | PRs |
|---------|----:|
| GO | 5 |
| NO-GO with a regression row | 3 |
| NO-GO with an unaccepted intentional row only | 1 |
| NO-GO with incidental rows only | 11 |

Incidental rows over the period, by `pattern`:

| pattern | rows |
|---------|-----:|
| anti-aliasing | 41 |
| font-bump | 17 |
| sub-pixel-drift | 9 |
| layout-shift | 2 |
| null | 1 |

The two `layout-shift` rows were on `pricing-mobile-375` in PR 2862 and
PR 2870. Both were added to `.visual-acceptance.yml` by the PR author to get
through. PR 2870's turned out to be a real margin collapse that shipped and
was reported by a customer. Largest diff among all incidental rows: 412 px.
The margin collapse diff was 1,380 px.
