# Atlas Design: component review notes (71)

Entry for range-slider (71 of 116), reviewed 26 Dec 2026 at main `586c3b4e` (Atlas 1.109.0) and fixed in the
same pass in Atlas Design 1.110.0. The automation state carries cursor 71; next: rating (72 of 116).

## 71. range-slider (reviewed 26 Dec 2026)

Source read at main `586c3b4e`: spec in `_core/atlas.data.js`, contract `_core/contracts/range-slider.json`, CSS
section 101 in `_core/atlas.css`, the enhancer that builds the custom track and thumbs over the native inputs and
keeps them in sync, `_core/component-tokens.json` (`range-slider`: root fill, root rail, label text), the class
registry, the four native contracts and the generated docs entry.

Present and correct: native range inputs stay inside the control and work without JavaScript; once enhanced the
thumbs are ARIA sliders with arrow, Page and Home/End keys and a minimum gap; the thumb grows a 44px hit area on
coarse pointers without changing its look; vertical orientation flips the axis and hides ticks; the active thumb
sits above its neighbour; the value output is tabular text; the invalid, read-only and disabled states all paint;
the native `accent-color` keeps the unenhanced input on brand.

### F1 (medium, component token layer): eleven colours across thumb, track and states read roles

`_core/component-tokens.json` held the fill, rail and label ink. Read straight from roles: the thumb ring
(`color.bg.surface`), the focus ring (`color.border.focus`), the output and tick ink (`color.text.secondary`),
the tick marks and the read-only fill and knob (`color.border.strong`), the invalid fill and knob and its hover
(`color.action.danger.bg`, `color.action.danger.bg-hover`), the disabled rail, fill and knob
(`color.bg.disabled`, `color.border.subtle`, `color.text.disabled`) and the knob hover and active fills
(`color.action.primary.bg-hover`, `color.action.primary.bg-active`). The knob resting fill and the native
accent read `color.action.primary.bg`, which the root fill token already holds.

Status: fixed in 1.110.0. Eleven tokens added under `range-slider`: `thumb-border`, `focus-ring`, `muted-text`,
`strong`, `danger`, `danger-hover`, `disabled-rail`, `disabled-fill`, `disabled-knob`, `knob.hover`,
`knob.active`; the knob resting fill and the accent read `root-fill`; no `--atlas-color-*` role is left in the
section and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): bare state names, one criterion missing

`states` was the list `["focus","dragging","disabled","read only","invalid"]`, not prose, and left out the hover
fill. `a11y.wcag` omitted 1.4.3 (text contrast) although the label, output and ticks are text.

Status: fixed in 1.110.0. Six states in prose: focus, dragging, hover, disabled, read only, invalid; the list
gains 1.4.3.

## Systemic notes from this pass

- Bare state names keep turning up (lightbox's a11y array, popover's states, now range-slider's); the build
  still accepts them. That guard is the next architecture fix owed.
- range-slider carries the most state tokens of any control so far; the read-only state reuses the same strong
  border colour for rail, fill and knob, which is why one token covers three reads.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the range-slider route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
