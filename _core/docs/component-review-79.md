# Atlas Design: component review notes (79)

Entry for tabs (79 of 116, index 75 in the contract order), reviewed 26 Dec 2026 at main `924c53b8`
(Atlas 1.117.0) and fixed in the same pass in Atlas Design 1.118.0. The automation state carries cursor 79; next:
toast (80 of 116).

## 79. tabs (reviewed 26 Dec 2026)

Source read at main `924c53b8`: spec in `_core/atlas.data.js`, contract `_core/contracts/tabs.json`, CSS
section 44 in `_core/atlas.css`, the APG enhancer (roving tabindex, arrow keys, automatic or manual activation,
vertical orientation, one visible panel), `_core/component-tokens.json` (`tabs`: list border, tab text, hover
bg, text-strong, text-disabled, indicator, pill fill and text, pill hover, segmented bg and thumb bg), the class
registry, the four native contracts and the generated docs entry.

Present and correct: selected state is styled from aria-selected, not a class; the list scrolls horizontally and
the focus ring is inset so it stays visible inside it; the tab has a 24px minimum block size and 44px on coarse
pointers; disabled tabs drop the hover fill; three appearances and three sizes; vertical orientation flips the
indicator and divider to the inline end; transitions stop under reduced motion through the shared motion
tokens.

### F1 (medium, typography and token layer): heading sizes on the tabs, one role and one elevation read raw

The md size set `heading-h6-size` and the lg size `heading-h5-size` without a leading. The segmented selected
tab read `color.text.primary` (already the strong tab ink token) and `var(--atlas-elevation-1)` directly.

Status: fixed in 1.118.0. The sizes take `body-small`, `body-base` and `body-large` with their leadings; the
segmented ink reads `tab-text-strong`; `tab.shadow` added (`{elevation.1}`, type shadow) and the box-shadow reads
it; no `--atlas-color-*` role is left in the section and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): selector-only state names, one criterion missing

`states` were the selector strings `[aria-selected=true]`, `[aria-disabled=true]`, `.atlas-tabs__tab:hover`, and
left out focus, appearance and size, and orientation. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 1.118.0. Six prose states: selected, hover, disabled, focus, appearance and size, orientation;
the list gains 1.4.3.

## Systemic notes from this pass

- tabs shares the segmented look with segmented-control; both now carry a shadow token for the selected thumb.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the tabs route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
