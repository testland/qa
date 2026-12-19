"""Checks on the rendered PDF. Runs in CI after `python -m report.build`."""
import pytest

pikepdf = pytest.importorskip("pikepdf")

from report.build import OUT  # noqa: E402


@pytest.fixture(scope="module")
def pdf():
    if not OUT.exists():
        pytest.skip("report not rendered; run python -m report.build first")
    with pikepdf.open(OUT) as doc:
        yield doc


def struct_elements(pdf):
    """All structure elements in the document."""
    kids = pdf.Root["/StructTreeRoot"]["/K"]
    if isinstance(kids, pikepdf.Dictionary):
        kids = [kids]
    return list(kids)


def test_is_tagged(pdf):
    assert "/StructTreeRoot" in pdf.Root
    assert bool(pdf.Root.get("/MarkInfo", {}).get("/Marked", False))


def test_has_language(pdf):
    assert str(pdf.Root.get("/Lang", "")) == "en"


def test_every_figure_has_alt_text(pdf):
    figures = [e for e in struct_elements(pdf) if e.get("/S") == "/Figure"]
    for fig in figures:
        assert str(fig.get("/Alt", "")).strip(), "figure without /Alt"
