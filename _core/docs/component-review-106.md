# Atlas Design: component review notes (106)

Entry for split-pane (106 of 116, index 102 in the contract order), reviewed 27 Dec 2026 at main `27e6e7010`
(Atlas 2.44) and fixed in the same pass in Atlas Design 2.45. The automation state carries cursor 106; next:
stat (107 of 116).

## 106. split-pane (reviewed 27 Dec 2026)

Source read at main `27e6e7010`: spec in `_core/atlas.data.js`, contract `_core/contracts/split-pane.json`, CSS
section 96 in `_core/atlas.css`, the enhancer (pointer drag, arrow keys, Home and End, Enter to collapse, min
sizes, size variable on the root), `_core/component-tokens.json` (`split-pane`: root line and bg, separator bg),
the class registry, the four native contracts and the generated docs entry.

Present and correct: two panes divided by a role=separator window splitter; horizontal and vertical orientations;
the divider line sits in a 24px pointer target; a grip pill marks it as draggable without relying on colour and
hides when disabled; the line thickens and takes the active colour on hover and while dragging; focus ring drawn
inside; panes stop taking pointer events while dragging; bordered variant with clip.

### F1 (medium, component token layer): four role reads on the bordered outline, the grip, the active line and the ring

`color.border.default` was read for the bordered outline and the disabled line, `color.bg.surface` for the grip
fill (the same value as the pane fill token), `color.action.primary.bg` for the hover and drag line, and
`color.border.focus` for the focus ring.

Status: fixed in 2.45. Three tokens added under `split-pane`: `border`, `line-active`, `focus-ring`; the grip
reads `root-bg` (one token per value); no `--atlas-color-*` role is left in the section and the spec token list
is recomputed from the section.

### F2 (medium, docs accuracy): clipped phrase in the description

The description ended "horizontal and vertical,  safe."; the word before "safe" was lost, the third clipped
direction phrase after toolbar and tree-view.

Status: fixed in 2.45. It reads "horizontal and vertical, right-to-left safe."

### F3 (low, docs: states and criteria): selector-only states, one criterion missing

`states` named the collapsed, dragging, disabled and not-collapsible attributes only and left out orientation.
`a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 2.45. Five prose states: collapsed, dragging, disabled, not collapsible, orientation; 1.4.3
added.

## Systemic notes from this pass

- Third clipped phrase of the same family (toolbar, tree-view, split-pane); the remaining components should be
  read for the same shape as they come up.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the split-pane route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
