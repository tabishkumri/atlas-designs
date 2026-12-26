# Atlas Design: component review notes (69)

Entry for progress-circle (69 of 116), reviewed 26 Dec 2026 at main `93e30cdf` (Atlas 1.107.0) and fixed in the
same pass in Atlas Design 1.108.0. The automation state carries cursor 69; next: radio-group (70 of 116).

## 69. progress-circle (reviewed 26 Dec 2026)

Source read at main `93e30cdf`: spec in `_core/atlas.data.js`, contract `_core/contracts/progress-circle.json`,
CSS section 91 in `_core/atlas.css`, the enhancer that eases the arc, `_core/component-tokens.json`
(`progress-circle`: root text, root fill, root track), the class registry, the four native contracts and the
generated docs entry.

Present and correct: role="progressbar" with a name (aria-label) and the value as text in the centre; the svg is
aria-hidden and unfocusable; indeterminate spins only when motion is allowed and stays a static quarter arc
under reduced motion; the zero-value round cap is switched off so no stray dot paints; the small size hides the
label visually only without a value; tabular numerals; the value drives stroke-dasharray through
--atlas-progress-value.

### F1 (medium, typography): display-large leading on the label, quote size at large

The root set a body-small size with the display-large leading, and the large size set the quote size. Same
family as progress, meter, menu F1, dialog F1 and the rest of the series.

Status: fixed in 1.108.0. The root takes `body-small` size and leading; the large size takes `body-large` size
and leading.

### F2 (medium, component token layer): fifteen role colours on the arc

`_core/component-tokens.json` held the text, default fill and track. The four tone fills
(`color.status.success.icon`, `warning.icon`, `danger.icon`, `info.icon`) and the eleven series fills
(`color.dataviz.1` to `11`) were read straight from roles.

Status: fixed in 1.108.0. Fifteen tokens added under `progress-circle`: `root.fill-success`,
`root.fill-warning`, `root.fill-danger`, `root.fill-info` and the flat `series-1` to `series-11` (the same
naming the meter review used); no `--atlas-color-*` role is left in the section and the spec token list is
recomputed from the section.

### F3 (low, docs: states and criteria): raw how, two criteria missing

`states` had two entries with code selectors and left out the zero case, the tones and series and the small
size's label handling. `a11y.wcag` omitted 1.4.1 (use of colour) and 1.4.3 (text contrast).

Status: fixed in 1.108.0. Five states in prose: determinate, indeterminate, zero, tones and series, small; the
list gains 1.4.1 and 1.4.3.

## Systemic notes from this pass

- meter and progress-circle now share the `series-1`..`series-11` flat token naming for dataviz colours; if a
  third chart component takes series colours it should follow the same names.
- progress-circle is not interactive; no target-size or keyboard findings.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the progress-circle
route and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
