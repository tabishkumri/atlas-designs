# Atlas Design: component review notes (113)

Entry for row-actions (113 of 116, index 109 in the contract order), reviewed 27 Dec 2026 at main `21ace6db3`
(Atlas 2.51) and fixed in the same pass in Atlas Design 2.52. The automation state carries cursor 113; next:
utility-bar (114 of 116).

## 113. row-actions (reviewed 27 Dec 2026)

Source read at main `21ace6db3`: spec in `_core/atlas.data.js`, contract `_core/contracts/row-actions.json`, CSS
section 116 in `_core/atlas.css` (1,243 characters), the popover enhancer shared with menu, the trigger button
(icon-button) and `_core/component-tokens.json` (`row-actions`: trigger text, trigger text-hover, menu bg), the
class registry, the four native contracts and the generated docs entry.

Present and correct: the contextual actions of one table row behind one compact trigger in the cell; the menu is
the shared menu component (elevation, item fills, focus and keyboard already reviewed); the destructive item
sits last behind a separator and carries its own ink and hover surface; the trigger already reads its own ink
and hover tokens; WCAG covered 1.3.1, 1.4.3, 1.4.11, 2.1.1, 2.4.3, 2.4.6, 2.5.3, 2.5.8 and 4.1.2.

### F1 (low, component token layer): one direct role read on the destructive item ink

`color.action.danger-ghost.text` was read twice (at rest and on hover or focus).

Status: fixed in 2.52. One token added under `row-actions`: `danger-text`; no `--atlas-color-*` role is left in
the section and the spec token list is recomputed from the section (4).

### F2 (low, docs: states and criteria): selector-style states, focus criterion missing

`states` described hover, open and danger item with selector fragments. `a11y.wcag` omitted 2.4.7 (the trigger
takes the standard focus ring).

Status: fixed in 2.52. Three prose states: hover, open, danger item; 2.4.7 added.

## Systemic notes from this pass

- Second section in a row (after export-menu) that delegates the menu styling to the shared menu; only the
  component's own trigger and one destructive ink remained.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the row-actions route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
