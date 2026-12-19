# buf breaking-rule tables and worked evolution patterns

Full rule-ID tables for buf's four breaking categories, plus worked
proto-evolution diffs. Sources:
[buf.build/docs/breaking/rules](https://buf.build/docs/breaking/rules)
and [protobuf.dev/programming-guides/proto3/](https://protobuf.dev/programming-guides/proto3/)
(both accessed 2026-12-19).

## Contents

- FILE (default)
- PACKAGE
- WIRE_JSON
- WIRE (most lenient)
- Worked evolution patterns: adding an optional field, renaming a
  field, promoting `int32` to `int64`, adding a field to a oneof

## FILE (default)

| Rule | Detects |
|---|---|
| `FIELD_NO_DELETE` | Deleted field, even with its number reserved (also in PACKAGE) |
| `ENUM_NO_DELETE` | Removed enum |
| `MESSAGE_NO_DELETE` | Removed message |
| `SERVICE_NO_DELETE` | Removed service |
| `FILE_NO_DELETE` | Removed file |
| `FIELD_SAME_NAME` | Renamed field |
| `FIELD_SAME_TYPE` | Type change |
| `FIELD_SAME_CARDINALITY` | singular <-> repeated |

## PACKAGE

| Rule | Detects |
|---|---|
| `PACKAGE_NO_DELETE` | Removed package |
| `PACKAGE_ENUM_NO_DELETE` | Enum deletion across files in package |
| `PACKAGE_MESSAGE_NO_DELETE` | Message deletion across files |

## WIRE_JSON

| Rule | Detects |
|---|---|
| `ENUM_VALUE_NO_DELETE_UNLESS_NUMBER_RESERVED` | Deleted enum value without reserve |
| `FIELD_NO_DELETE_UNLESS_NUMBER_RESERVED` | Deleted field without reserve |
| `FIELD_SAME_JSON_NAME` | JSON field name change |

## WIRE (most lenient)

| Rule | Detects |
|---|---|
| `FIELD_WIRE_COMPATIBLE_TYPE` | Type change incompatible at wire level (allows int32->int64 etc.) |
| `FIELD_WIRE_COMPATIBLE_CARDINALITY` | Cardinality change incompatible at wire |

## Worked evolution patterns

### Adding an optional field

Safe (always):

```diff
 message User {
   string name = 1;
+  string nickname = 2;
 }
```

### Renaming a field

Add the new field and deprecate the old one; do not delete it yet. Under the
default FILE category, deleting `nickname` fails `FIELD_NO_DELETE` even when
its number is reserved, and buf's rules page recommends deprecating instead:

```diff
 message User {
   string name = 1;
-  string nickname = 2;
+  string nickname = 2 [deprecated = true];
+  string display_name = 3;
 }
```

Consumers migrate from `nickname` to `display_name` while both exist (the
server fills both during the migration). Delete `nickname` and add
`reserved 2; reserved "nickname";` only in a planned breaking release.

### Promoting `int32` to `int64`

Wire-compatible per protobuf3 docs:

```diff
 message Counter {
-  int32 count = 1;
+  int64 count = 1;
 }
```

Old clients writing int32 still parse correctly. Old clients reading new int64
data truncate silently if the value exceeds int32 range.

### Adding a field to a oneof

Possible, with care. protobuf.dev says "Be careful when adding or removing
oneof fields": old code parses the new data without error, but sees the new
member as an unknown field, so its oneof reads as `NOT_SET`, which it cannot
tell apart from "never set".

```diff
 message Event {
   oneof body {
     string text = 1;
     bytes binary = 2;
+    string emoji = 3;  // old readers: body is NOT_SET
   }
 }
```

Before adding: make sure old readers handle `NOT_SET` as "maybe a newer
variant" rather than as an error or a default. Never move an existing field
into the oneof instead; protobuf.dev lists "Moving fields into an existing
`oneof`" as not safe.
