# Atlas Design: component review notes (112)

Entry for export-menu (112 of 116, index 108 in the contract order), reviewed 27 Dec 2026 at main `2eafeee5f`
(Atlas 2.50) and fixed in the same pass in Atlas Design 2.51. The automation state carries cursor 112; next:
row-actions (113 of 116).

## 112. export-menu (reviewed 27 Dec 2026)

Source read at main `2eafeee5f`: spec in `_core/atlas.data.js`, contract `_core/contracts/export-menu.json`, CSS
section 115 in `_core/atlas.css` (1,920 characters, the smallest section so far), the popover enhancer shared
with menu, `_core/component-tokens.json` (`export-menu`: format text, trigger gap, item gap), the class registry,
the four native contracts and the generated docs entry.

Present and correct: one control that asks the server for a file in one of a few formats, each with the line on
what it is for and what happens after it is chosen; the browser never builds the file; the menu is wider than a
plain action menu because every item carries a name and a sentence; the format label takes the overline role so
the badge column lines up; the description takes the body-small role with its leading; the menu itself is the
shared menu component (elevation, item fills, hover, disabled and focus already tokenized in the menu review);
WCAG list already covered 1.3.1, 1.4.3, 1.4.11, 2.1.1, 2.4.3, 2.4.7, 2.5.8 and 4.1.2.

### F1 (low, component token layer): one direct role read on the description ink

`color.text.secondary` was read for the description, the same value as the existing `format-text` token.

Status: fixed in 2.51. The description reads `format-text`; no token was added (one token per value); no
`--atlas-color-*` role is left in the section and the spec token list is recomputed from the section (13).

### F2 (low, docs: states): selector-style states

`states` described open, item disabled and hover with selector fragments (popover-open, aria-disabled, hover on
the shared menu item).

Status: fixed in 2.51. Three prose states: open, item disabled, hover.

## Systemic notes from this pass

- The export-menu section is the smallest in the review and delegates every interactive style to the shared
  menu; nothing else needed changing.
- The 2.50 CSS audit header carried the pre-build line count (13,599); 2.51 corrects it to the built 13,618.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the export-menu route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
