# Definition of Done - items team (rev. 2026-06-02, commit a71f3c0)

A PR is done when all of these are true:

1. Approved by at least one engineer other than the author.
2. Unit test coverage on changed files is at least 80% (lcov from CI).
3. Public API changes are reflected in openapi/openapi.yaml.
4. Deployed to staging and the smoke suite is green.
5. Every acceptance criterion on the story is covered by a passing test.
6. New endpoints record a request timer via metrics.timer().
7. CI is green on the PR head.
