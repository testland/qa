# Proposal: halve the integration layer

Minutes per defect caught, last quarter:

| Tier | Run minutes | Defect fixes | Minutes per defect |
|---|---:|---:|---:|
| Unit | 1,900 | 38 | 50 |
| Integration | 6,400 | 52 | 123 |

Integration costs about 2.5x what unit does per defect, and it is 6,400 of
our 18,100 test minutes. Deleting the slowest 56 integration files would save
roughly 4,000 minutes a quarter. End-to-end is excluded from this proposal
because it only runs on merge and nightly.
