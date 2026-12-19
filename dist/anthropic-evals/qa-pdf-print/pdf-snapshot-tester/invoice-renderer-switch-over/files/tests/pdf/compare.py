from PIL import Image, ImageChops


def diff_ratio(actual_path, baseline_path, noise=5):
    a = Image.open(actual_path).convert("RGB")
    b = Image.open(baseline_path).convert("RGB")
    if a.size != b.size:
        return 1.0
    diff = ImageChops.difference(a, b)
    if not diff.getbbox():
        return 0.0
    changed = sum(1 for px in diff.getdata() if max(px) > noise)
    return changed / (a.size[0] * a.size[1])
