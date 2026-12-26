# Atlas Design: component review notes (94)

Entry for data-grid (94 of 116, index 90 in the contract order), reviewed 27 Dec 2026 at main `3e3afde8`
(Atlas 2.32) and fixed in the same pass in Atlas Design 2.33. The automation state carries cursor 94; next:
description-list (95 of 116).

## 94. data-grid (reviewed 27 Dec 2026)

Source read at main `3e3afde8`: spec in `_core/atlas.data.js`, contract `_core/contracts/data-grid.json`, CSS
section 61 in `_core/atlas.css`, the custom element enhancer (upgrades the table to role grid, roving focus,
sort, selection, inline edit, pointer and keyboard column resize with Narrower/Wider buttons), the three
component tokens (`data-grid`: root bg, editor bg, resize buttons bg), the class registry, the four native
contracts and the generated docs entry.

Present and correct: works as a plain scrollable table without JS; sticky header row; roving focus with the ring
drawn inside the cell because the grid clips; sortable header cells with no nested button (one tab stop) and
arrows that move to the start on end-aligned numeric columns; resize via pointer drag, buttons and keyboard
(Ctrl+Shift+Left/Right, +, -, 0) with a 24px hit area that grows to 44px on coarse pointers; inline editor; grid
semantics kept in narrow containers instead of stacking.

### F1 (medium, component token layer): fourteen role reads

Read straight from roles: `color.border.default`, `border.subtle`, `border.strong`, `border.input`,
`color.text.primary`, `text.secondary`, `text.link-hover`, `color.bg.hover`, `bg.selected`,
`color.action.primary.bg`, and the secondary action pair `border`, `bg`, `text`, `bg-hover` on the resize
buttons.

Status: fixed in 2.33. Fourteen tokens added under `data-grid`: `border`, `border-subtle`, `border-strong`,
`text`, `text-secondary`, `hover-bg`, `selected-bg`, `accent`, `editor-border`, `link-hover`, `button-border`,
`button-bg`, `button-text`, `button-bg-hover`; no `--atlas-color-*` role is left in the section and the spec token
list is recomputed from the section.

### F2 (low, typography): display-large leading on the resize buttons

The resize buttons set `display-large` leading on a 24px icon button.

Status: fixed in 2.33. The line-height is dropped; the icon button centres its glyph in the grid.

### F3 (low, docs: states and criteria): selector-only states, two criteria missing

`states` used selector fragments and omitted column resize. `a11y.wcag` omitted 1.4.3 (text contrast) and 2.4.7
(focus visible).

Status: fixed in 2.33. Seven prose states: ready, sorted, selected row, editing, read-only, focus, column resize;
the list gains 1.4.3 and 2.4.7.

## Systemic notes from this pass

- The secondary action pair now sits on its own component tokens in carousel, code-block and data-grid; it is
  the third component where a cut of the action pair was read straight from the role.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the data-grid route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
