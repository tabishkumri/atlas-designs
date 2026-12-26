# Atlas Design: component review notes (108)

Entry for table (108 of 116, index 104 in the contract order), reviewed 27 Dec 2026 at main `478cd41cd`
(Atlas 2.46) and fixed in the same pass in Atlas Design 2.47. The automation state carries cursor 108; next:
tag (109 of 116).

## 108. table (reviewed 27 Dec 2026)

Source read at main `478cd41cd`: spec in `_core/atlas.data.js`, contract `_core/contracts/table.json`, CSS
section 60 in `_core/atlas.css` (11,088 characters, the largest section so far), the sort enhancer, the four
component tokens (`table`: root bg, root text, root text-secondary, bordered border), the class registry, the
four native contracts and the generated docs entry.

Present and correct: native table with caption, scope headers, sortable header buttons that fill the cell (one
target per header), numeric columns that reverse the caret so labels align to digits, sticky header and sticky
first column with the corner above, edge shadows that only show on a side with content and work in both
directions, scroll padding under the sticky header (2.4.11), striped and hover and selected rows, brand-filled
emphasis column, bordered, plain, sm, md and lg variants, a stacked layout under 36rem that requires explicit
ARIA roles, links switching to the hover ink on hover and selected rows.

### F1 (medium, component token layer): role reads across the scroller, rows, headers and sort controls

Read straight from roles: `color.bg.surface` (scroll cover, sticky first cell), `color.border.strong` (scroll
shadow, header and footer rules), `color.bg.brand-muted` (emphasis column), `color.border.default` (wrap, plain
header), `color.border.subtle` (cell divider, sticky first inline rule), `color.text.secondary` (caption, empty
row, stacked label), `color.bg.hover` (row and sort hover), `color.bg.selected`, `color.action.primary.bg`
(selected bar), `color.text.primary` (sort hover, sorted header, row header) and `color.text.link-hover`.

Status: fixed in 2.47. Eight tokens added under `table`: `scroll-bg`, `emphasis-bg`, `border`, `border-strong`,
`hover-bg`, `selected-bg`, `accent`, `link-hover`; the striped rows and sticky corner read `root-bg`, the caption
and row headers read the existing text tokens, and the divider reads `bordered-border` (one token per value); no
`--atlas-color-*` role is left in the section and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): selector-style states, one criterion missing

`states` described sort, hover, selected, busy, focus and sort-button hover with selector fragments. `a11y.wcag`
omitted 1.4.3 (text contrast).

Status: fixed in 2.47. Five prose states: sort, hover, selected, busy, focus; 1.4.3 added.

## Systemic notes from this pass

- The shared scroll-shadow block at the top of the table section also styles data-grid, code-block's pre and
  chart-frame's plot; those three read the table tokens for their edge cover now. A later pass could lift the four
  scroller tokens into a shared place, but it would touch four components.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the table route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
