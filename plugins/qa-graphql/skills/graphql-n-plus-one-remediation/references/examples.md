# Worked examples

## Contents

- Worked example 1: a passthrough with a missing include
- Worked example 2: one HTTP call per row

Two scenarios that exercise the Step 2 classification and the Step 3 fix
choice end to end.

## Worked example 1: a passthrough with a missing include

Input resolver:

```typescript
Post: {
  comments: (post) => post.comments,  // looks like a passthrough
}
```

This matches the "safe passthrough" row in Step 2 only if the parent query
loaded `comments`. Prisma returns related records only when the query asks
via `include` or `select`
([prisma.io](https://www.prisma.io/docs/orm/prisma-client/queries/relation-queries)),
so check the parent query first. If `Query.posts` has no
`include: { comments: true }`, `post.comments` is not on the result and the
field resolves to null (or a non-null error). The N+1 arrives with the usual
repair, a query per post in the child resolver:

```typescript
Post: {
  comments: (post) => prisma.comment.findMany({ where: { postId: post.id } }),
}
```

Prisma's dataloader batches `findUnique()` queries but not `findMany()`
([prisma.io query optimization](https://www.prisma.io/docs/orm/prisma-client/queries/query-optimization-performance),
accessed 2026-12-19), so this runs one query per post. In an ORM whose
relation getters lazy-load, the original passthrough is this same N+1,
hidden behind a property read.

Confirm with the query log rather than by reading:

```typescript
const prisma = new PrismaClient({ log: ["query"] });
// Run the failing query, then count emitted statements.
// N statements of the form SELECT ... FROM Comment WHERE postId = ?
// confirms the fan-out; one SELECT ... WHERE postId IN (...) is the fix.
```

Report:

```markdown
**Pattern:** N+1 via a per-post `findMany` in `Post.comments`.

**Location:** `resolvers/post.ts:67`

`Query.posts` does not include comments, so `Post.comments` runs a
separate `findMany` per post, which Prisma does not batch.

**Fix:** B if every `posts` query needs comments: add
`include: { comments: true }` to the `Query.posts` resolver. A if
`comments` is also reached from other parents, or if the comment list per
post is large enough that eager joining causes duplication of post
columns across comment rows.
```

## Worked example 2: one HTTP call per row

Input resolver:

```typescript
User: {
  paymentMethod: (user) => paymentClient.fetchById(user.paymentMethodId),
}
```

Report:

~~~markdown
**Pattern:** N+1 via per-row HTTP call to the payment service.

**Location:** `resolvers/user.ts:34`

Worse than a database N+1: every invocation pays full network round-trip
latency, and the calls contend for the HTTP client's connection pool.

**Fix:** A (DataLoader) wrapping a batch endpoint.

```typescript
const paymentLoader = new DataLoader<string, PaymentMethod | null>(
  async (ids) => {
    const found = await paymentClient.fetchMany([...ids]);   // batch endpoint
    return ids.map(id => found.find(p => p.id === id) ?? null);
  }
);
```

The re-map is required: the batch endpoint may return rows in any order and
may omit unknown ids, and DataLoader requires the values array to match the
keys array in both length and index order
([github.com/graphql/dataloader](https://github.com/graphql/dataloader)).

If the payment service has no batch endpoint, the fix is cross-team: add
the batch endpoint first, then wrap it. Fixes B and C do not apply, since
the data lives outside the database the parent query reads.
~~~
