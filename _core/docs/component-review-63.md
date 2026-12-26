# Atlas Design: component review notes (63)

Entry for meter (63 of 116), reviewed 26 Dec 2026 at main `29345712` (Atlas 1.101.0) and fixed in the same
pass in Atlas Design 1.102.0. The automation state carries cursor 63; next: navbar (64 of 116).

## 63. meter (reviewed 26 Dec 2026)

Source read at main `29345712`: spec in `_core/atlas.data.js`, contract `_core/contracts/meter.json`, CSS
section 90 in `_core/atlas.css`, the enhancer for `data-atlas-announce`, `_core/component-tokens.json`
(`meter`, 3 tokens: root track, root good fill, root text), the class registry, the four native contracts and
the generated docs entry.

Present and correct: the native `<meter>` draws the bar and the div form carries `role="meter"` with
aria-valuemin, aria-valuemax, aria-valuenow and aria-valuetext; the value and a status word are text, so state
is never colour alone; a shape marker (circle, triangle, diamond) repeats the status without colour; the header,
label and status already use the body-small role; three sizes set the height; the division of jobs with
progress is stated in the spec; reduced-motion-safe transitions use the motion tokens.

### F1 (medium, component token layer): almost every colour read a semantic role

`_core/component-tokens.json` held only the track, the good fill and the text. Read straight from roles: the
warning and poor fills (`color.status.warning.icon`, `color.status.danger.icon`), the label ink
(`color.text.primary`), the three status inks (`color.status.success.text`, `warning.text`, `danger.text`),
the bar outline (`color.border.input`), the neutral tone fill (`color.action.primary.bg`), the series track
(`color.bg.surface`) and the eleven series fills (`color.dataviz.1` to `11`). The header and neutral status ink
reads `color.text.secondary`, which the root text token already holds.

Status: fixed in 1.102.0. Twenty tokens added under `meter`: `root.warn`, `root.bad`, `label.text`,
`status.optimum-text`, `status.suboptimum-text`, `status.poor-text`, `bar.border`, `series-track`,
`tone-neutral-fill` and `series.1` to `series.11`; the header and neutral status read `root-text`. The CSS
reads the tokens (no `--atlas-color-*` role is left in the section) and the spec token list is recomputed from
the section.

### F2 (low, docs: states): state names without the rules

`states` named optimum, suboptimum and poor with a one-line how each and left out the fixed tones and the
series colours the section paints.

Status: fixed in 1.102.0. Five states in prose: optimum, suboptimum, poor, fixed tone and series.

## Systemic notes from this pass

- meter carried the largest role count of any component so far (21 colours); the dataviz series are mirrored as
  eleven flat component tokens (`series-1` to `series-11`) so a chart can restyle one bar without touching the
  palette.
- meter is not interactive, so no target-size or keyboard findings; its a11y block already named the native
  element, the div form and the announce option.
- The spec's wording (measurement, not task progress) matches progress's opposite wording; neither duplicates
  the other.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the meter route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
