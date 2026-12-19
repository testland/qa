from sam import invoke


def test_reads_dimensions(png_b64):
    result = invoke("MetadataFunction", {"image": png_b64})
    assert (result["width"], result["height"]) == (1200, 800)


def test_reports_mode(png_b64):
    assert invoke("MetadataFunction", {"image": png_b64})["mode"] == "RGB"
