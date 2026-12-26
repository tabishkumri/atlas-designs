# Atlas Design: component review notes (86)

Entry for tree-view (86 of 116, index 82 in the contract order), reviewed 27 Dec 2026 at main `777e8815`
(Atlas 2.24) and fixed in the same pass in Atlas Design 2.25. The automation state carries cursor 86; next:
avatar (87 of 116).

## 86. tree-view (reviewed 27 Dec 2026)

Source read at main `777e8815`: spec in `_core/atlas.data.js`, contract `_core/contracts/tree-view.json`, CSS
section 55 in `_core/atlas.css`, the APG enhancer (roving focus, arrows, Home/End, typeahead, single selection,
level indentation), `_core/component-tokens.json` (`tree-view`: tree text, icon text, row bg), the class
registry, the four native contracts and the generated docs entry.

Present and correct: role="tree"/"treeitem"/"group" with aria-expanded and aria-selected; the chevron follows the
reading direction; a leaf keeps the chevron footprint so labels align; indentation comes from the level variable
on each item; the focus ring sits on the row, inset, so the tree can scroll; hover and selected fills; 44px rows
on coarse pointers; motion only when allowed.

### F1 (medium, docs accuracy and typography): clipped phrase in the description, heading role on the tree text

The description read "expand/collapse with -aware arrows" (the word before the dash was lost), and the tree set
`heading-h6` size and leading (the same 14/22 as body-base).

Status: fixed in 2.25. The description now says "right-to-left aware arrows"; the tree takes `body-base` size and
leading.

### F2 (low, component token layer): the selected fill and the focus ring read roles

`_core/component-tokens.json` held the tree ink, icon ink and hover fill. The selected row fill read
`color.bg.selected` and the row focus ring read `color.border.focus`.

Status: fixed in 2.25. Two tokens added under `tree-view`: `row.bg-selected`, `focus-ring`; no `--atlas-color-*`
role is left in the section and the spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): selector-only state names, one criterion missing

`states` were the selector strings `[aria-expanded=true]` and `[aria-selected=true]`, and left out hover, focus and
the leaf marker. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 2.25. Five prose states: expanded, selected, hover, focus, leaf; the list gains 1.4.3.

## Systemic notes from this pass

- This is the second clipped "-aware" description after toolbar; both came from the same earlier edit. Other
  components that mention direction should be checked for the same shape as they come up.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the tree-view route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
