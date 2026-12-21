import base64
import io

from sam import invoke


def test_thumbnail_fits_bounding_box(png_b64):
    result = invoke("ThumbnailFunction", {"image": png_b64, "max": 256})
    assert result["width"] == 256
    assert result["height"] == 171


def test_thumbnail_is_png(png_b64):
    result = invoke("ThumbnailFunction", {"image": png_b64, "max": 128})
    assert base64.b64decode(result["image"])[:8] == b"\x89PNG\r\n\x1a\n"


def test_rejects_non_image():
    result = invoke("ThumbnailFunction", {"image": base64.b64encode(b"hello").decode(), "max": 64})
    assert result["error"] == "unsupported_image"
