# Atlas Design: component review notes (70)

Entry for radio-group (70 of 116), reviewed 26 Dec 2026 at main `ee8cffd3` (Atlas 1.108.0) and fixed in the
same pass in Atlas Design 1.109.0. The automation state carries cursor 70; next: range-slider (71 of 116).

## 70. radio-group (reviewed 26 Dec 2026)

Source read at main `ee8cffd3`: spec in `_core/atlas.data.js`, contract `_core/contracts/radio-group.json`, CSS
section 22 in `_core/atlas.css`, `_core/component-tokens.json` (`radio-group`: input bg, border, border-hover,
border-checked, border-invalid, bg-disabled, border-disabled, dot-disabled, legend text), the class registry, the
four native contracts and the generated docs entry. radio-group has no JS enhancer: the native fieldset and
radios do the roving and grouping.

Present and correct: a native `<fieldset>` with a real `<legend>`; each radio sits inside its `<label>` so the row
is clickable; checked is a shape change (ring plus inner dot), not colour alone; invalid marks every unchecked
radio and choosing clears it; hover excludes checked, disabled and invalid; disabled dims both the control and
the label; the focus ring is the shared one; targets are the minimum and 44px on coarse pointers; items align
the circle to the first line with a calculated margin; the reduced-motion rule removes the dot transition; the
five states were already written in prose.

### F1 (low, component token layer): the option ink and its disabled ink read roles

The option row read `color.text.primary` and the disabled row `color.text.disabled`. Both values already had
radio-group tokens: the legend text (`color.text.primary`) and the input dot-disabled ink (`color.text.disabled`).
The build's one-token-per-value rule forbids a second token for either.

Status: fixed in 1.109.0. The option row reads `legend-text` and the disabled row `input-dot-disabled`; no token
was added, no `--atlas-color-*` role is left in the section, and the spec token list is recomputed from the
section.

### F2 (low, accessibility metadata): text contrast criterion missing

`a11y.wcag` listed 1.4.1, 1.4.11 and the rest but not 1.4.3 (text contrast), although the legend and options are
text.

Status: fixed in 1.109.0. The list gains 1.4.3.

## Systemic notes from this pass

- This is the first pass with no new tokens: radio-group already carried a full token set (input, dot, legend),
  and the review only had to route two remaining role reads to tokens that were already there.
- The one-token-per-value rule is doing real work: both candidate tokens were duplicates, and the build said so.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the radio-group route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
