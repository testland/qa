// WCAG 2.x contrast helpers used by the CI token check.

export function parseColor(value) {
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) {
    return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  }
  const m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    // Alpha only changes how the colour layers on the page, not the colour
    // itself, so the check measures the RGB channels.
    const [r, g, b] = m[1].split(',').map((s) => Number(s.trim()));
    return [r, g, b];
  }
  throw new Error(`Unsupported colour: ${value}`);
}

function channel(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance([r, g, b]) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(fg, bg) {
  const a = relativeLuminance(parseColor(fg));
  const b = relativeLuminance(parseColor(bg));
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}
