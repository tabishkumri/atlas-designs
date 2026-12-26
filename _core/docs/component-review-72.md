# Atlas Design: component review notes (72)

Entry for rating (72 of 116), reviewed 26 Dec 2026 at main `0449cfd7` (Atlas 1.110.0) and fixed in the same
pass in Atlas Design 1.111.0. The automation state carries cursor 72; next: scroll-area (73 of 116).

## 72. rating (reviewed 26 Dec 2026)

Source read at main `0449cfd7`: spec in `_core/atlas.data.js`, contract `_core/contracts/rating.json`, CSS
section 86 in `_core/atlas.css`, the enhancer (blocked changes in read-only, aria-readonly on the group),
`_core/component-tokens.json` (`rating`: root empty, root full, item outline), the class registry, the four native
contracts and the generated docs entry.

Present and correct: a native radio group of stars with hidden-but-focusable radios and the label as the hit
area; a half star gets its own half target so 2.5.8 holds; the focus ring sits on the glyph, and on the half
label for a half radio, so half and whole read differently; the static display form is role="img" with a clamped
value; hover preview only where hover exists and never in read-only or disabled; disabled dims the stars while
aria-disabled keeps the radios focusable; the four states were already prose and detailed; targets are the
minimum and 44px on coarse pointers.

### F1 (low, component token layer): the disabled and invalid star colours read roles

`_core/component-tokens.json` held the empty outline, the filled star and the item focus outline. The disabled
states read `color.border.subtle` and `color.text.disabled`, and the invalid state read `color.action.danger.bg`
for both the outline and the fill.

Status: fixed in 1.111.0. Three tokens added under `rating`: `root.disabled-empty`, `root.disabled-full`,
`root.invalid`; no `--atlas-color-*` role is left in the section and the spec token list is recomputed from the
section.

### F2 (low, accessibility metadata): text contrast criterion missing

`a11y.wcag` omitted 1.4.3 (text contrast) although the group has a legend and the display form shows a numeric
value as text.

Status: fixed in 1.111.0. The list gains 1.4.3.

## Systemic notes from this pass

- rating is the second form control in a row whose interaction and state prose were already strong; the token
  layer was the gap.
- The invalid state uses one danger value for outline and fill, so it fits one token.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the rating route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
