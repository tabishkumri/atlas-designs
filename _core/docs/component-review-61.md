# Atlas Design: component review notes (61)

Entry for menu (61 of 116), reviewed 26 Dec 2026 at main `a6ae7cc0` (Atlas 1.99.0) and fixed in the same
pass in Atlas Design 1.100.0. The automation state carries cursor 61; next: menubar (62 of 116).

## 61. menu (reviewed 26 Dec 2026)

Source read at main `a6ae7cc0`: spec in `_core/atlas.data.js`, contract `_core/contracts/menu.json`, CSS
section 37 in `_core/atlas.css`, JS enhancer `_core/src/*menu*.js` (the shared popover position helper, roving
focus, typeahead, submenus, RTL-aware arrows, `atlas:select`), `_core/component-tokens.json` (`menu`, 3 tokens),
the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and two examples exist; items are native buttons so Enter and Space need no ARIA key code; the
ring is drawn inside the item so the scrolling menu does not clip it; disabled items stay focusable; the caret
and arrows mirror through `--_dir`; the target is 24px and 44px on coarse pointers; the fallback hides an
unplaced popover.

### F1 (medium, typography): heading-h6 on the menu surface, shortcut with font-size only

The root set `heading-h6` size and leading for the menu text and `.atlas-menu__shortcut` set the body-small
size without its leading. Same family as dialog F1, drawer F1, hover-card F1, alert F1 and banner F1.

Status: fixed in 1.100.0. The root takes `body-base`; the shortcut takes `body-small-leading`.

### F2 (medium, component token layer): elevation, fills and inks read roles

`_core/component-tokens.json` held only the surface fill, text and border. The elevation (`elevation.3`), the
item hover fill (`color.bg.hover`), the checked fill (`color.bg.selected`), the disabled ink
(`color.text.disabled`), the danger ink (`color.status.danger.text`), the shortcut and group label ink
(`color.text.secondary`) and the separator divider (`color.border.subtle`) were read straight from semantic
roles. The item ink read `color.text.primary`, which the root text token already holds.

Status: fixed in 1.100.0. Seven tokens added under `menu`: `root.shadow`, `item.bg-hover`, `item.bg-selected`,
`item.text-disabled`, `item.text-danger`, `muted-text`, `separator-border`; the item ink reads `root-text`; the
CSS reads them and the spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): raw selectors, four criteria missing

`states` printed `:popover-open`, `[aria-checked=true]`, `[aria-disabled=true]` and left out the item hover and
focus fill, the danger ink and the motion. `a11y.wcag` omitted 1.4.3, 1.4.11, 2.1.2 and 2.4.7.

Status: fixed in 1.100.0. Six states in prose (open, item hover and focus, checked, disabled, danger, motion);
the list gains 1.4.3, 1.4.11, 2.1.2 and 2.4.7.

## Systemic notes from this pass

- Typography: menu F1 joins dialog, drawer, hover-card, lightbox, alert-dialog, bottom-sheet, alert, banner,
  text-field, textarea, toggle-button and tag-input.
- Component token layer: menu F2 is now the seventeenth overlay tested against the layer; the menu and the
  context menu share the surface rules, but context-menu's review (1.93.0) noted its surface states come from
  menu. That note should be revisited: the item states now read menu tokens, and context-menu reads none.
- Version numbering: this release is 1.100.0; the series keeps its 1.x line.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the menu route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
