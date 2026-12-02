# Checkout flake - findings

**Conclusion: order dependence.**

- Shuffled order doubled the failure rate, 15% -> 30%. Biggest relative jump
  of the realistic conditions.
- 4 workers also went up, 15% -> 20%, so there is probably some contention
  on top.
- The throttled-network row is not meaningful: CI never throttles, so 80%
  under an artificial proxy tells us nothing about CI.
- Viewport and single-test runs look normal.

**Fix:** #2291 resets the shared customer fixture in `beforeEach`, so test
order can no longer matter.

**Plan:** merge #2291 today, take checkout out of quarantine tomorrow.
