# Vega / Vega-Lite spec validation

Vega reference for `chart-render-tests`: validate Vega + Vega-Lite
specifications against the JSON Schema (vega.github.io/schema), test
cross-engine compatibility (Vega-Lite compiles to Vega per the
canonical compiler), and verify data-binding correctness. Pair with
[d3.md](d3.md) when Vega specs render to SVG; pair with
[chartjs.md](chartjs.md) when rendered to Canvas.

Vega-Lite specs (**Mark**, **Encoding**, **Data**) compile to Vega,
which renders to SVG/Canvas, per the [Vega-Lite docs]. Tests validate
a spec is well-formed AND produces the expected rendered output.

## When to use

- BI tool / data product builds Vega-Lite specs from user input;
  verify generated specs are valid before render.
- Library upgrade (Vega 5 → Vega 6) - verify existing specs still
  compile + render.
- Custom encoding rules in spec generation - assert the produced
  spec matches the expected mark+encoding shape.

## How to use

1. Install a JSON Schema validator (Ajv) plus the bundled Vega-Lite
   schema; compile the validator **once** and cache it (Step 1).
2. Assert schema validity of every generated spec before anything
   else - compiler errors on an invalid spec are cryptic (Step 1).
3. Add structural assertions that the mark + encoding match the
   intended chart shape, beyond bare schema validity (Step 2).
4. Compile Vega-Lite to Vega as a second gate after the schema (Step 3);
   compile does not catch a field the data lacks, so also assert
   field names against the data (Step 3).
5. Confirm the three gates in one end-to-end test (**Worked example**).
6. For render-time, composition, transform, interaction, and
   spec-snapshot coverage, see
   [vega-advanced-spec-tests.md](vega-advanced-spec-tests.md).

## Step 1 - JSON Schema validation

Per the [Vega-Lite docs], the spec is JSON; it has a published
JSON Schema. Validate:

```js
import Ajv from 'ajv';
import schema from 'vega-lite/vega-lite-schema.json';

const ajv = new Ajv({ strict: false });
const validate = ajv.compile(schema);

test('generated bar spec is valid Vega-Lite', () => {
  const spec = generateBarSpec({ x: 'quarter', y: 'revenue' });
  const valid = validate(spec);
  if (!valid) {
    console.log(validate.errors);
  }
  expect(valid).toBe(true);
});
```

The import path is `vega-lite/vega-lite-schema.json` from vega-lite 6.1
on; 6.x does not export `vega-lite/build/vega-lite-schema.json`, which
fails with `ERR_PACKAGE_PATH_NOT_EXPORTED` (it still works on 5.x)
([vega-lite package exports]).

Schema URL pattern: `https://vega.github.io/schema/vega-lite/v6.json`,
the `$schema` value in the [Vega-Lite spec docs] for Vega-Lite 6 (track
the major version you install).

## Step 2 - Spec structural assertions

Beyond schema validity, assert business-relevant structure:

```js
test('spec uses correct mark + encoding for bar chart', () => {
  const spec = generateBarSpec({ x: 'quarter', y: 'revenue' });

  expect(spec.mark.type).toBe('bar');
  expect(spec.encoding.x.field).toBe('quarter');
  expect(spec.encoding.x.type).toBe('nominal');
  expect(spec.encoding.y.field).toBe('revenue');
  expect(spec.encoding.y.type).toBe('quantitative');
});
```

## Step 3 - Compilation test (Vega-Lite → Vega)

Per the [Vega-Lite docs]: "Vega-Lite compiles a Vega-Lite
specification into a lower-level, more detailed Vega specifications
and rendered using Vega's compiler."

```js
import * as vl from 'vega-lite';

test('Vega-Lite compiles to valid Vega', () => {
  const vlSpec = generateBarSpec(...);
  const vegaSpec = vl.compile(vlSpec).spec;

  // Validate Vega spec against Vega schema
  const vegaValid = validateVegaSchema(vegaSpec);
  expect(vegaValid).toBe(true);
});
```

Compilation throws on some broken specs, often with a cryptic message
(an unknown mark type gave a `TypeError` on vega-lite 6.5.0), but it is
not a full validity check: per the [Vega-Lite compile docs], warnings
go to the logger (the console by default) instead of throwing, so an invalid
aggregate op only warns, and a field the data does not have passes
both the schema and compile with no warning (checked on vega-lite
6.5.0). Keep the schema gate first and assert field names against the
dataset's columns (inline `data.values` here; for URL data, check
against the source's column list):

```js
test('encoded fields exist in the data', () => {
  const spec = generateBarSpec({ x: 'quarter', y: 'revenue' });
  const columns = Object.keys(spec.data.values[0]);
  expect(columns).toContain(spec.encoding.x.field);
  expect(columns).toContain(spec.encoding.y.field);
});
```

## Worked example

One test that proves a BI builder's bar-spec generator produces a
spec that is schema-valid, correctly encoded, AND compiles - the
three core gates in a single first run:

```js
import Ajv from 'ajv';
import vlSchema from 'vega-lite/vega-lite-schema.json';
import * as vl from 'vega-lite';

const validate = new Ajv({ strict: false }).compile(vlSchema);

test('generated bar spec is valid, correctly encoded, and compiles', () => {
  const spec = generateBarSpec({ x: 'quarter', y: 'revenue' });

  // Gate 1 - schema-valid
  expect(validate(spec)).toBe(true);

  // Gate 2 - correct mark + encoding
  expect(spec.mark.type).toBe('bar');
  expect(spec.encoding.x.field).toBe('quarter');
  expect(spec.encoding.y.type).toBe('quantitative');

  // Gate 3 - compiles to Vega without throwing
  expect(() => vl.compile(spec)).not.toThrow();
});
```

That single test is the minimum a runtime-generated spec must pass
before render. Render-time and semantic verification build on it -
see the advanced reference below.

## Advanced tests

Render-to-SVG assertions, multi-view composition (facet / layer /
concat / repeat), data-transform verification, interaction
parameters, and spec-snapshot regression each get a full worked test
in [vega-advanced-spec-tests.md](vega-advanced-spec-tests.md).

## Anti-patterns

| Anti-pattern | Why it fails | Fix |
|---|---|---|
| Skip JSON Schema validation; compile direct | Compiler errors are cryptic | Step 1 first |
| Test only the rendered output, not the spec | Spec gen bugs hide behind correct render | Step 2 + spec snapshot (references) |
| Hardcoded Vega-Lite v4 schema | Schema upgrades change validity | Pin AND track |
| Skip transform tests | Aggregate / filter bugs ship silently | Transform test (references) |
| Use `mark: 'bar'` shorthand mixed with object form | Schema accepts both; downstream code may not | Pick one form per project |

## Limitations

- Vega specs are large; full schema validation is slow on big
  spec corpora. Cache compiled validators.
- Vega-Lite is *opinionated* - some custom visuals require
  dropping to plain Vega.
- Per-engine renderers (browser SVG vs canvas vs Vega-Embed +
  worker) differ subtly; pin engine in tests.

## References

- [Vega-Lite docs] - grammar, mark + encoding + data, compilation
  to Vega, multi-view composition, transforms, interactions
- [Vega-Lite spec docs] - `$schema` URL for v6; [Vega-Lite compile
  docs] - logger and warnings; [vega-lite package exports] - the
  `./vega-lite-schema.json` export (all accessed 2026-12-19)
- Advanced render / composition / transform / interaction / snapshot
  tests: [vega-advanced-spec-tests.md](vega-advanced-spec-tests.md)
- [chartjs.md](chartjs.md), [d3.md](d3.md) - sister references for
  rendered-output testing

[Vega-Lite docs]: https://vega.github.io/vega-lite/docs/
[Vega-Lite spec docs]: https://vega.github.io/vega-lite/docs/spec.html
[Vega-Lite compile docs]: https://vega.github.io/vega-lite/usage/compile.html
[vega-lite package exports]: https://registry.npmjs.org/vega-lite/latest
