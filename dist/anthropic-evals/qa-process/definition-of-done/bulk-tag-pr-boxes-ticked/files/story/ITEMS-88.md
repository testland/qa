# ITEMS-88 Bulk tag items
- AC-1: A user can apply up to 100 tags-to-items assignments in one request.
- AC-2: Requests over the limit are rejected with a clear error.
- AC-3: If any item in the batch does not exist, no tags are applied.

Tests in test/routes/bulkTag.test.ts (from CI run 8840, all passed):
- tags 3 items in one call
- rejects 101 item ids with 422
- returns 404 when an item id is unknown
- keeps existing tags when adding new ones
