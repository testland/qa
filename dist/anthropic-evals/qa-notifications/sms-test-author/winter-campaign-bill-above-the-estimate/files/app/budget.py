"""Usage: python -m app.budget campaigns/<name>.json"""
import json
import sys

from app.segments import count_segments

PRICE_PER_SEGMENT_USD = 0.0083  # contracted US rate


def estimate(campaign):
    total = 0.0
    for msg in campaign["messages"]:
        total += count_segments(msg["body"]) * msg["recipients"] * PRICE_PER_SEGMENT_USD
    return round(total, 2)


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as fh:
        print(f"${estimate(json.load(fh)):,.2f}")
