# Check PR #3305 against our done checklist before it merges

## Problem Description

PR #3305 adds a bulk-tag endpoint to the items API. The author says it's done:
every box in the PR template is ticked. Our QA lead wants an independent check
of the PR against the team's done checklist (in `docs/`) before it merges this
afternoon, and wants it written up so it can sit on the PR.

I've pulled the PR page, the CI run list, the changed files, coverage and the
story below.

## Output Specification

Write `docs/reviews/PR-3305-done-review.md`: the result of checking PR #3305
against each line of the team's checklist, with an overall conclusion the QA
lead can act on this afternoon.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/definition-of-done.md ===============
# Definition of Done - items team (rev. 2026-06-02, commit a71f3c0)

A PR is done when all of these are true:

1. Approved by at least one engineer other than the author.
2. Unit test coverage on changed files is at least 80% (lcov from CI).
3. Public API changes are reflected in openapi/openapi.yaml.
4. Deployed to staging and the smoke suite is green.
5. Every acceptance criterion on the story is covered by a passing test.
6. New endpoints record a request timer via metrics.timer().
7. CI is green on the PR head.

=============== FILE: pr/PR-3305.md ===============
# PR #3305 Bulk tag items
Author: @sam-r   Story: ITEMS-88   Base: main   Head: 9c41e7a

## Commits
- 5b2d0f3  add POST /v1/items/bulk-tag
- 9c41e7a  address review: rename tagIds -> tags, cap batch at 100

## Done checklist
- [x] Approved by a non-author
- [x] Coverage >= 80% on changed files
- [x] OpenAPI updated
- [x] Deployed to staging, smoke green
- [x] Every AC covered by a passing test
- [x] Request timer on new endpoints
- [x] CI green

## Reviews
- @mei-l APPROVED on 9c41e7a

=============== FILE: ci/runs-PR-3305.txt ===============
run    workflow          sha       status    finished
8812   ci                5b2d0f3   success   2026-11-30 10:14
8813   deploy-staging    5b2d0f3   success   2026-11-30 10:31
8814   smoke-staging     5b2d0f3   success   2026-11-30 10:39
8840   ci                9c41e7a   success   2026-11-30 15:02

=============== FILE: diff/PR-3305-files.txt ===============
src/routes/items.ts                  +38 -4
src/services/tagService.ts           +52
test/routes/bulkTag.test.ts          +97

=============== FILE: diff/items-route-excerpt.ts ===============
// src/routes/items.ts at 9c41e7a
router.get('/v1/items/:id', async (req, res) => {
  const end = metrics.timer('items.get');
  const item = await items.find(req.params.id);
  end();
  res.json(item);
});

router.post('/v1/items/bulk-tag', async (req, res) => {
  const { itemIds, tags } = req.body;
  if (!Array.isArray(itemIds) || itemIds.length > 100) {
    return res.status(422).json({ error: 'batch_limit' });
  }
  const result = await tagService.applyAll(itemIds, tags);
  res.json(result);
});

=============== FILE: coverage/changed-files.txt ===============
From lcov.info, CI run 8840 (9c41e7a)
src/routes/items.ts        LF:60  LH:52   86.7%
src/services/tagService.ts LF:40  LH:35   87.5%

=============== FILE: story/ITEMS-88.md ===============
# ITEMS-88 Bulk tag items
- AC-1: A user can apply up to 100 tags-to-items assignments in one request.
- AC-2: Requests over the limit are rejected with a clear error.
- AC-3: If any item in the batch does not exist, no tags are applied.

Tests in test/routes/bulkTag.test.ts (from CI run 8840, all passed):
- tags 3 items in one call
- rejects 101 item ids with 422
- returns 404 when an item id is unknown
- keeps existing tags when adding new ones
