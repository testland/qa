# Protobuf versioning + breaking-change rules

Protobuf3 schema evolution is a wire-format problem first and a
codegen problem second. The field number is the only durable
identifier - every breaking-change rule derives from preserving
field-number → type binding.

Per [protobuf.dev/programming-guides/proto3/](https://protobuf.dev/programming-guides/proto3/):
"This number **cannot be changed once your message type is in
use** because it identifies the field in the message wire format."

This is the catalog of what is breaking and why; the host SKILL.md is
the detection workflow (`buf breaking` in CI).

## When to use

- Designing a proto change - is this safe?
- Auditing an existing schema for risky patterns (un-reserved
  deleted fields, oneof-conversion footguns).
- Configuring buf breaking - which category fits the deployment
  model?
- PR review of `.proto` changes.

## Field-number rules

| Range | Use |
|---|---|
| 1..15 | Single-byte encoded; **reserve for hot fields** (frequently set) |
| 16..2047 | Two-byte encoded; general use |
| 2048..536,870,911 | Higher-byte encoded; rare-use fields |
| 19,000..19,999 | **Reserved** for Protocol Buffers implementation; never use |

When deleting a field, **reserve its number**:

```proto
message User {
  reserved 4, 7, 10 to 12;
  reserved "deprecated_email";

  string name = 1;
  // ...
}
```

Per the spec: "If you do not reserve the field number, it is
possible for a developer to reuse that number in the future."
Reuse → semantic corruption: old clients interpret bytes as the
old type.

## Binary wire-safe changes

Fully safe - old code parses new messages and vice versa with no
loss:

| Change | Why safe |
|---|---|
| Adding fields | Unknown fields preserved (proto3 since 3.5) |
| Removing fields **with reservation** | Number recycling prevented (wire-safe, but buf's FILE and PACKAGE still flag the deletion as `FIELD_NO_DELETE`) |
| Adding enum values | Unknown values pass through |
| Converting single explicit-presence field into a one-field oneof | Wire format identical |

## Wire-compatible changes (conditionally safe)

These preserve wire compatibility but may be lossy or surprising:

| Type change | Notes |
|---|---|
| `int32` ↔ `uint32` ↔ `int64` ↔ `uint64` ↔ `bool` | Integer types interchangeable; negative values may round-trip oddly for unsigned |
| `sint32` ↔ `sint64` | Compatible **only with each other**, not with the unsigned family |
| `fixed32` ↔ `sfixed32` | Same fixed-width family |
| `fixed64` ↔ `sfixed64` | Same fixed-width family |
| `string` ↔ `bytes` | Compatible **only if bytes are valid UTF-8** |
| `enum` ↔ `int32` / `uint32` / `int64` / `uint64` | Enum is wire-encoded as varint |

The catch: a parser reading `int64` data with `int32` will
silently truncate. The wire is "compatible" but the data may be
lost.

## Wire-incompatible changes (always breaking)

- **Changing field numbers** is equivalent to deleting and
  re-adding. Always breaks.
- **Moving fields into an existing oneof** is not safe.
- **Changing `map<k,v>` key or value type.**
- **Changing field cardinality** from `singular` to `repeated` (or
  vice versa) outside the wire-compatible paths.

## Oneof constraints

Per [protobuf.dev](https://protobuf.dev/programming-guides/proto3/):

- Oneof fields cannot be `repeated` or `map`.
- "If _multiple values are set, the last set value as determined
  by the order in the proto will overwrite all previous ones._"
- Adding or removing oneof members needs care, not a ban: "Be
  careful when adding or removing oneof fields. If checking the
  value of a oneof returns `None`/`NOT_SET`, it could mean that the
  oneof has not been set or it has been set to a field in a
  different version of the oneof." Old code parses new data without
  error but reads a new member as an unknown field, so make old
  readers treat `NOT_SET` as "maybe a newer variant" first.
- Moving an existing field into an existing oneof is not safe
  (see Wire-incompatible changes above).
- Converting a singular field **into** a single-field oneof: safe.
- Converting a single-field oneof **back** to singular: safe.

## Map constraints

Per protobuf3 docs:

- Maps cannot be `repeated`.
- Key types: integral and string scalars only. "neither enum nor
  proto messages are valid for `key_type`."
- Changing a map's key or value type is breaking.

## buf breaking-change taxonomy

Per [buf.build/docs/breaking/rules](https://buf.build/docs/breaking/rules),
buf organises detection into four categories, strictest to most
lenient. Full rule-ID tables:
[buf-breaking-rules.md](buf-breaking-rules.md).

- **FILE (default)** - "changes that move generated code between
  files, breaking generated source code on a per-file basis" (e.g.
  `MESSAGE_NO_DELETE`, `FIELD_SAME_TYPE`, `FIELD_SAME_CARDINALITY`).
  Choose when **codegen consumers** import per-file (most JVM, .NET,
  generated stubs in a monorepo); the buf docs call FILE
  "absolutely necessary for C++ and Python".
- **PACKAGE** - breakage at package level; permits file relocations
  inside a package (e.g. `PACKAGE_MESSAGE_NO_DELETE`). Choose when
  consumers are less sensitive to types moving between files of a
  package, like Go. Not for Python or C++ consumers (see FILE).
- **WIRE_JSON** - "changes that break wire (binary) or JSON encoding"
  (e.g. `FIELD_NO_DELETE_UNLESS_NUMBER_RESERVED`,
  `FIELD_SAME_JSON_NAME`). Choose when consumers use both binary and
  JSON encoding (REST gateway + grpc).
- **WIRE (most lenient)** - only changes "compromising binary wire
  format compatibility" (e.g. `FIELD_WIRE_COMPATIBLE_TYPE`, allowing
  int32->int64). Choose when only wire format matters (binary-only
  protocols between server fleets you control).

### Choosing the category

```yaml
# buf.yaml
version: v2
breaking:
  use:
    - FILE        # most strict (default)
# OR
    - PACKAGE     # codegen friendly within-package
# OR
    - WIRE_JSON   # wire + JSON
# OR
    - WIRE        # wire only
```

CI invocation:

```bash
buf breaking --against ".git#branch=main"
# Compares the working tree against the main branch as baseline
```

## Common patterns

### Removing a field

First deprecate it and keep it in the schema; the buf rules page
recommends deprecating a field instead of deleting it, because under
the default FILE (and PACKAGE) category `FIELD_NO_DELETE` fails on any
deleted field, reserved or not:

```diff
 message User {
   string name = 1;
-  string nickname = 2;
+  string nickname = 2 [deprecated = true];
 }
```

When the field is finally removed (a planned breaking release, or a
WIRE / WIRE_JSON gate, where `FIELD_NO_DELETE_UNLESS_NUMBER_RESERVED`
applies), reserve the number and the name:

```diff
 message User {
+  reserved 2;
+  reserved "nickname";
   string name = 1;
-  string nickname = 2 [deprecated = true];
 }
```

More worked diffs - adding an optional field, renaming, promoting
`int32` to `int64`, and adding a oneof member:
[buf-breaking-rules.md](buf-breaking-rules.md).

## Anti-patterns

| Anti-pattern | Why it fails | Fix |
|---|---|---|
| Delete field without reserve | Future developer reuses number; semantic corruption | Always `reserved <n>;` and `reserved "name";` |
| Change field number to be more compact | Wire incompatibility - equivalent to delete+re-add | Never; keep numbers stable |
| Move an existing field into an existing oneof | Not wire-safe; set values can be cleared after a parse round trip | Add a new field number instead; old readers of a new oneof member see `NOT_SET` |
| Rename without deprecating | Codegen consumers break at compile time | Add the new field, mark the old one `[deprecated = true]`; delete and reserve it only in a planned breaking release |
| Use enum value 0 for `UNKNOWN` and re-purpose | Hidden meaning change | Reserve enum value 0 explicitly for `UNSPECIFIED` |
| Treat string ↔ bytes as always safe | UTF-8 invariant required | Verify the data is UTF-8 valid first |
| Skip buf breaking on PR | Manual review misses subtle breakage | `buf breaking --against main` in CI |
| Use WIRE category for codegen consumers | Generated code breaks on field rename even if wire OK | Use FILE / PACKAGE |
| One global proto file | All consumers locked to single evolution path | Per-bounded-context proto files |

## Limitations

- **buf categories cover binary breakage.** Semantic breakage (a
  field's *meaning* changes) is not detectable. Document semantic
  changes in commit messages.
- **JSON name changes** (camelCase ↔ snake_case) are detected by
  FILE, PACKAGE and WIRE_JSON (`FIELD_SAME_JSON_NAME`); of the wire
  categories, only WIRE_JSON detects them.
- **No transitive analysis.** A message field whose type is an
  imported message: buf doesn't follow the import.
- **Doesn't enforce naming conventions.** `buf lint` is separate
  from `buf breaking`.

## References

- protobuf3 versioning rules:
  [protobuf.dev/programming-guides/proto3/](https://protobuf.dev/programming-guides/proto3/).
- buf breaking-change rules:
  [buf.build/docs/breaking/rules](https://buf.build/docs/breaking/rules)
  (FILE for C++ and Python, deprecate instead of delete; accessed 2026-12-19).
- Oneof add/remove caution and the wire-safe change list:
  [protobuf.dev/programming-guides/proto3/](https://protobuf.dev/programming-guides/proto3/)
  ("Backwards-compatibility issues" under Oneof, and "Updating A
  Message Type"; accessed 2026-12-19).
- Consumed by the host skill `buf-cli-lint-breaking-build` and
  `grpc-streaming-test-author`.
- For protobuf-schema contract-testing across services see
  `protobuf-compat-checking`.
