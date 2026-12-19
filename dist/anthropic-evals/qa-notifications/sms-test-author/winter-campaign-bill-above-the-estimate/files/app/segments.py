"""SMS segment count, used by the campaign budget tool."""
import math
import re

# Emoji and pictographs force Unicode (UCS-2) encoding.
_UNICODE = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF]")


def encoding(text):
    return "UCS-2" if _UNICODE.search(text) else "GSM-7"


def count_segments(text):
    per_segment = 70 if encoding(text) == "UCS-2" else 160
    return max(1, math.ceil(len(text) / per_segment))
