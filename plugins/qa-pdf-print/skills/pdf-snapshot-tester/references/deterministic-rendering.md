# Deterministic PDF rendering

Non-deterministic PDF metadata and host font substitution are the two
environment factors that invalidate baselines. Normalize both before
diffing, or rely on image diff (which is metadata-free by construction).

## Strip non-deterministic PDF metadata

PDFs include `/CreationDate`, `/ID`, sometimes `/ModDate`. These change
per run and break byte diffs. `qpdf` (11.10 or later for `--remove-info`
and `--remove-metadata`) normalizes most of them:

```bash
qpdf --deterministic-id \
     --remove-info \
     --remove-metadata \
     out.pdf normalized.pdf
```

Per the [qpdf CLI docs]: `--deterministic-id` builds `/ID` from the
output's content instead of the time and file name (it cannot be used
when writing an encrypted file); `--remove-info` drops every `/Info`
entry except `/ModDate`; `--remove-metadata` drops the XMP `/Metadata`
stream. No qpdf option clears `/ModDate`, and the docs give no
guarantee that different qpdf versions write the same bytes.

Normalized files help when inspecting a PDF, but the bytes still change
whenever the PDF writer changes how it compresses streams. Keep the
image diff (render + pixel-diff) as the gate: it is metadata-free by
construction.

## Font-substitution detection

Missing fonts on the rendering host produce visually-different output.
`pdfinfo` has no font option ([pdfinfo man page]). Poppler's `pdffonts`
lists every font with an `emb` column that reads `yes` when the font is
embedded, and `pdffonts -subst` lists the substitute fonts Poppler uses
for the ones that are not ([pdffonts man page]). Fail the run when any
font is not embedded:

```python
import subprocess

out = subprocess.run(
    ["pdffonts", "out.pdf"], capture_output=True, text=True, check=True,
).stdout
not_embedded = []
for line in out.splitlines()[2:]:  # skip the header and the dashes
    cols = line.split()
    # each row ends with: emb sub uni object-number generation
    if len(cols) >= 6 and cols[-5] == "no":
        not_embedded.append(cols[0])
if not_embedded:
    raise RuntimeError(f"Fonts not embedded (host will substitute): {not_embedded}")
```

For CI, install the production font pack via the package manager or
check fonts into the repo for deterministic builds.

## Sources

Accessed 2026-12-19.

- [qpdf CLI docs] - `--deterministic-id`, `--remove-info`, `--remove-metadata`
- [qpdf release notes] - `--remove-info` and `--remove-metadata` are new in 11.10.0
- [pdffonts man page] - `emb` column, `-subst`
- [pdfinfo man page] - option list (no font listing)

[qpdf CLI docs]: https://qpdf.readthedocs.io/en/stable/cli.html
[qpdf release notes]: https://qpdf.readthedocs.io/en/stable/release-notes.html
[pdffonts man page]: https://manpages.debian.org/bookworm/poppler-utils/pdffonts.1.en.html
[pdfinfo man page]: https://manpages.debian.org/bookworm/poppler-utils/pdfinfo.1.en.html
