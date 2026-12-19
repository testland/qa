from sam import invoke


def test_max_is_clamped(png_b64):
    result = invoke("ThumbnailFunction", {"image": png_b64, "max": 99999})
    assert result["width"] == 1200


def test_missing_image_field():
    assert invoke("MetadataFunction", {})["error"] == "missing_image"
