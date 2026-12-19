---
name: wcag-color-contrast
description: "Use for any question about color contrast or whether colors pass WCAG, including quick checks of a few hex values and hard-to-read text: WCAG 2.2 text, large-text and non-text contrast ratios (4.5:1, 3:1) at AA and AAA, the measurement formula, palette and component reviews, and bulk checks over CSS and design tokens."
---

# wcag-color-contrast

## Overview

WCAG 2.2 specifies three color-contrast Success Criteria
([wcag22][wcag22]). SC 1.4.13 sets no contrast ratio; it is listed
because the tooltips and popovers checked for contrast must meet it
too:

[wcag22]: https://www.w3.org/TR/WCAG22/

| SC      | Level | What it covers                                                       |
|---------|-------|----------------------------------------------------------------------|
| 1.4.3   | AA    | Text contrast minimums - **4.5:1** normal, **3:1** large.           |
| 1.4.6   | AAA   | Enhanced text contrast - **7:1** normal, **4.5:1** large.            |
| 1.4.11  | AA    | Non-text contrast - UI components and graphics - **3:1**.           |
| 1.4.13  | AA    | Not contrast: Content on Hover/Focus - dismissible, hoverable, persistent.|

**Large text** per WCAG 2.2 ([wcag22][wcag22]): 18pt+ regular OR
14pt+ bold (24px / 18.66px in browsers default; 19px+ if bold).

## When to use

- Designing a new color palette / design tokens.
- Reviewing a component's CSS for contrast violations.
- Setting up bulk-checking of design tokens via tooling.
- Authoring per-component a11y checklists (paired with
  `screen-reader-test-author` references/wcag-checklist.md).
- Configuring per-rule severity in
  `axe-a11y`.

## Contrast ratios

### Text (SC 1.4.3 - Level AA)

| Text size                                  | Required ratio |
|--------------------------------------------|----------------|
| Normal text (<18pt regular, <14pt bold)    | **4.5:1**       |
| Large text (≥18pt regular OR ≥14pt bold)   | **3:1**         |

**Exceptions** per [wcag22][wcag22]:

- Pure decoration (text in a logo, "lorem ipsum" filler).
- Inactive UI components (a disabled button): no contrast
  requirement, so do not report disabled text as a failure
  ([Understanding 1.4.3][u143]).
- Logotypes - brand text within a logo.
- Incidental text (text within an image of running text where the
  image isn't an essential conveyance of information).

### Text (SC 1.4.6 - Level AAA)

The enhanced version doubles down: **7:1** normal, **4.5:1** large.
Use this for accessibility-first products (educational platforms,
public-sector services).

### UI components and graphics (SC 1.4.11 - Level AA, NEW in 2.1)

Visual presentation of UI components and graphical objects must
have **3:1** contrast against adjacent colors. This applies to:

- Form input borders.
- Focus indicators (per
  `wcag-keyboard-navigation`
  SC 2.4.7).
- Icon buttons that don't have text labels.
- Visual state indicators (toggle switches, checkboxes).
- Required-field indicators that rely on color alone.

### Content on Hover or Focus (SC 1.4.13 - Level AA)

Tooltips, dropdowns, and other content that appears on hover/focus
must satisfy three conditions:

| Condition       | Meaning                                                       |
|-----------------|---------------------------------------------------------------|
| **Dismissible** | User can dismiss the additional content without moving pointer or focus (typically: Esc key), unless it communicates an input error or does not obscure or replace other content. |
| **Hoverable**   | If the content appears on hover, the user can move the pointer onto the additional content without dismissing it. |
| **Persistent**  | The additional content remains visible until the user dismisses it, hover/focus moves elsewhere, OR the information is no longer valid. |

Most "tooltip" libraries fail one of these - typically Hoverable
(pointer leaves trigger → tooltip dismisses → can't read it).

## Measuring contrast

The WCAG contrast formula uses **relative luminance** (per
[wcag22][wcag22] formula):

```
ratio = (L1 + 0.05) / (L2 + 0.05)
```

where `L1` is the relative luminance of the lighter color and `L2`
of the darker. Ratios run from 1:1 (identical colors) to 21:1
(black on white).

To check one element:

1. Classify it: normal text, large text (at least 24px regular or
   about 18.5px bold, per [Understanding 1.4.3][u143]), or non-text
   (a component boundary, focus indicator, icon or state indicator).
2. Pick the minimum: 4.5:1 normal text, 3:1 large text, 3:1
   non-text (AA); 7:1 and 4.5:1 for text at AAA.
3. Resolve the painted colors. If the foreground has `opacity` or an
   alpha channel, composite it over the real background first:
   `co = Cs x αs + Cb x (1 - αs)` per channel, for an opaque backdrop
   ([Compositing 5.1][comp]).
4. Compute the ratio from the resolved colors with a tool below and
   compare it with the minimum from step 2.
5. Repeat for every background the element sits on and every theme
   (light, dark, high contrast).

You don't compute it manually - use a tool:

| Tool                              | Notes                                              |
|-----------------------------------|----------------------------------------------------|
| WebAIM Contrast Checker           | https://webaim.org/resources/contrastchecker/      |
| Chrome DevTools                   | Element panel → Styles → color swatch → Contrast.  |
| Figma plugins (Stark, Able)       | Inline check during design.                        |
| `polished` (npm) `getContrast()`  | Programmatic check in tests / lint rules.          |
| `axe-core`                        | Reports all on-screen contrast violations during a scan (axe-a11y). |

## Common ratios for canonical color pairings

| Foreground / background       | Ratio           | Notes                  |
|-------------------------------|-----------------|------------------------|
| `#000000` on `#FFFFFF`        | 21:1            | Maximum.               |
| `#FFFFFF` on `#000000`        | 21:1            | Reversed; same.        |
| `#767676` on `#FFFFFF`        | 4.54:1          | Just passes 4.5:1.     |
| `#999999` on `#FFFFFF`        | 2.85:1          | Fails AA normal text.  |
| `#0000EE` (default link) on `#FFFFFF` | 9.40:1  | Passes AAA.            |
| `#FF0000` on `#FFFFFF`        | 4.00:1          | Fails AA normal text.  |

The "just-passes" boundary `#767676` is a design pitfall - small
font-rendering shifts on Windows ClearType can drop the perceived
contrast below 4.5:1. Aim for ≥5:1 in practice.

## Design token bulk checking

When the project has a design-token system (e.g.
`--color-text-primary: #1a1a1a`), check token combinations
en masse:

```javascript
// scripts/check-contrast.js
const { getContrast } = require('polished');

const tokens = require('../tokens/colors.json');

const TEXT_PAIRS = [
  ['--color-text-primary', '--color-bg-default'],
  ['--color-text-secondary', '--color-bg-default'],
  ['--color-text-on-primary', '--color-bg-primary'],
  ['--color-link', '--color-bg-default'],
  ['--color-error', '--color-bg-default'],
];

const violations = [];
for (const [fg, bg] of TEXT_PAIRS) {
  const ratio = getContrast(tokens[fg], tokens[bg]);
  if (ratio < 4.5) {
    violations.push({ fg, bg, ratio: ratio.toFixed(2) });
  }
}

if (violations.length > 0) {
  console.error('Contrast violations:', violations);
  process.exit(1);
}
```

Wire into CI per `a11y-violation-gate`.

## Common failures

| Pattern                                              | Why it fails                                            | Fix                                |
|------------------------------------------------------|---------------------------------------------------------|------------------------------------|
| `color: #999` on white                                | 2.85:1 - fails AA.                                      | Darken to `#767676` or darker.    |
| Placeholder text in `#aaa`                            | 2.32:1; 1.4.3 covers placeholder text ([Understanding 1.4.3][u143]). | Darken to ≥4.5:1 OR remove placeholder reliance and use visible labels. |
| White text on a brand-color button                    | Many brand colors fail 4.5:1 with pure white.          | Darken the brand color OR add a darker tone for hover/active. |
| Focus ring `#aaa` on a `#fff` background              | 2.32:1 - fails SC 1.4.11 (3:1).                          | Use `#666` or darker; or add a 1px outline that contrasts both ways. |
| Required-field marker via red-only `*`                | `#FF0000` on white is 4.00:1 - fails 4.5:1 for normal text - **and** is color-alone (SC 1.4.1). | Darken the red (`#CC0000` is 5.89:1) and add a non-color cue: text "(required)" or an icon. |

## Anti-patterns

| Anti-pattern                                                  | Why it fails                                                       | Fix |
|---------------------------------------------------------------|---------------------------------------------------------------------|-----|
| Designing in pure RGB (`#3CB371`) without a CIELab-aware tool | Two colors with the same RGB distance can have wildly different luminance ratios. | Use a tool that computes WCAG-formula ratio. |
| Asserting contrast at the **token** level only                 | Tokens are correct but actual rendered contrast differs (transparency, pseudo-elements, dark mode). | Bulk-check token pairs AND scan the rendered DOM via axe-core. |
| Single-mode token check                                       | Light-mode pairs pass but dark-mode pairs fail.                   | Check every theme variant. |
| Using `opacity` / `rgba` for subtle text                       | The browser blends; perceived contrast against the background is whatever the blended result computes to - often below threshold. | Compute the blended color first; check that. |

## References

- [wcag22][wcag22] - WCAG 2.2 SCs 1.4.3, 1.4.6, 1.4.11, 1.4.13.
- [Understanding 1.4.3][u143] - large text in px, placeholder text,
  inactive components (accessed 2026-12-19).
- [Compositing and Blending 1, 5.1 Simple alpha compositing][comp]
  (accessed 2026-12-19).
- WebAIM Contrast Checker - https://webaim.org/resources/contrastchecker/
- WCAG contrast formula (luminance) - https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
  (ratios in this file computed with it, 2026-12-19)
- `wcag-keyboard-navigation` - for SC 2.4.7 focus-indicator contrast.
- `axe-a11y` - runtime contrast checker.
- `a11y-violation-gate` - 
  CI gate for contrast (and other) violations.

[u143]: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
[comp]: https://www.w3.org/TR/compositing-1/
