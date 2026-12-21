# Lambda integration suite takes 19 minutes in CI

## Problem Description

`tests/integration` has 41 tests across the two functions in `template.yaml`
(three representative files are below; the rest follow the same pattern). The
job takes 19 minutes on the standard 2-vCPU GitHub runner and is now the
slowest check on every PR. Per test, almost all of the time is the function
being started from scratch.

These tests exist for one reason: the thumbnail function depends on Pillow's
compiled wheels, and last year a build that passed in-process on our macOS
laptops crashed in Lambda. So the tests must keep running the functions inside
the Lambda runtime containers. Importing the handlers into pytest is not an
option.

## Output Specification

- Get the integration job comfortably under 5 minutes without giving up the
  in-container execution.
- Change `tests/integration/sam.py`, `tests/integration/conftest.py` and the CI
  workflow as needed. The test functions' assertions must stay as they are
  (changing how they call the function is fine).
- Write `tests/integration/README.md` explaining how the suite runs now.

## Input Files

Extract the following files before beginning.

=============== FILE: template.yaml ===============
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Description: media-pipeline

Globals:
  Function:
    Runtime: python3.12
    Timeout: 20
    MemorySize: 1024

Resources:
  ThumbnailFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: src/thumbnail/
      Handler: app.handler

  MetadataFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: src/metadata/
      Handler: app.handler

=============== FILE: src/thumbnail/requirements.txt ===============
Pillow==11.0.0

=============== FILE: tests/integration/sam.py ===============
import json
import subprocess


def invoke(function, event):
    """Run one invocation in a fresh Lambda runtime container."""
    proc = subprocess.run(
        ["sam", "local", "invoke", function, "--event", "-"],
        input=json.dumps(event),
        text=True,
        capture_output=True,
        check=True,
    )
    return json.loads(proc.stdout.strip().splitlines()[-1])

=============== FILE: tests/integration/conftest.py ===============
import base64
import pathlib

import pytest

FIXTURES = pathlib.Path(__file__).parent / "fixtures"


@pytest.fixture
def png_b64():
    return base64.b64encode((FIXTURES / "sample-1200x800.png").read_bytes()).decode()

=============== FILE: tests/integration/test_thumbnail.py ===============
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

=============== FILE: tests/integration/test_metadata.py ===============
from sam import invoke


def test_reads_dimensions(png_b64):
    result = invoke("MetadataFunction", {"image": png_b64})
    assert (result["width"], result["height"]) == (1200, 800)


def test_reports_mode(png_b64):
    assert invoke("MetadataFunction", {"image": png_b64})["mode"] == "RGB"

=============== FILE: tests/integration/test_limits.py ===============
from sam import invoke


def test_max_is_clamped(png_b64):
    result = invoke("ThumbnailFunction", {"image": png_b64, "max": 99999})
    assert result["width"] == 1200


def test_missing_image_field():
    assert invoke("MetadataFunction", {})["error"] == "missing_image"

=============== FILE: .github/workflows/integration.yml ===============
name: integration
on: [pull_request]
jobs:
  lambda:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with: { python-version: '3.12' }
      - uses: aws-actions/setup-sam@v2
      - run: pip install pytest
      - run: sam build --use-container
      - run: pytest tests/integration -q
