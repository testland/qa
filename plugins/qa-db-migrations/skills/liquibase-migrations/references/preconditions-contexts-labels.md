# Preconditions, contexts and labels

Detail for Steps 4 and 5 of the liquibase-migrations skill.

## Preconditions

Changesets can declare preconditions that must hold before they're
applied (or the changeset is skipped / failed):

```yaml
- changeSet:
    id: 3
    author: alice
    preConditions:
      - onFail: MARK_RAN     # if precondition fails, mark as run without executing
      - onError: MARK_RAN
      - tableExists: { tableName: users }
    changes:
      - addColumn: { tableName: users, columns: [{ column: { name: status, type: varchar(20) }}] }
```

Common precondition predicates: `tableExists`, `columnExists`,
`viewExists`, `indexExists`, `foreignKeyConstraintExists`,
`changeSetExecuted`, `dbms` (e.g., only-on-postgresql),
`primaryKeyExists`, `sqlCheck` (custom SQL returning a single value).

`onFail` / `onError` actions: `HALT` (default - fails the run),
`CONTINUE`, `MARK_RAN`, `WARN`.

## Contexts and labels

Selective changeset execution per environment / feature:

```yaml
- changeSet:
    id: 4
    author: alice
    contexts: dev,test          # with --context-filter, runs only if dev or test is selected
    labels: experimental         # with --label-filter, selectable by label
    changes:
      - createTable: { tableName: feature_x_audit, columns: [...] }
```

A comma in a context expression means OR. The filter applies only when
the run passes one: with no `--context-filter`, "every undeployed
changeset in your changelog runs, even if they have context attached"
([contexts](https://docs.liquibase.com/concepts/changelogs/attributes/contexts.html),
accessed 2026-12-19), and with no `--label-filter`, `update` deploys
all changesets "whether they have labels or not"
([labels](https://docs.liquibase.com/concepts/changelogs/attributes/labels.html),
accessed 2026-12-19). Pass the filter on every run that must skip a
changeset, production included.

Run with filters at apply time:

```bash
liquibase update --context-filter="dev,test"     # --contexts before 4.24 (deprecated)
liquibase update --label-filter="!experimental"  # exclude experimental
```
