# Atlas Design: component review notes (53)

Entry for command-palette (53 of 116), reviewed 26 Dec 2026 at main `a9e7fcfb` (Atlas 1.91.0) and fixed in the
same pass in Atlas Design 1.92.0. The automation state carries cursor 53; next: context-menu (54 of 116).

## 53. command-palette (reviewed 26 Dec 2026)

Source read at main `a9e7fcfb`: spec in `_core/atlas.data.js`, contract
`_core/contracts/command-palette.json`, CSS section 84 in `_core/atlas.css`, JS enhancer
`_core/src/*command-palette*.js` (search filtering, groups, listbox with `aria-activedescendant`, optional
mod+K hotkey, the shared dialog helper, the status count), `_core/component-tokens.json` (`command-palette`,
3 tokens), the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and three examples exist; focus stays in the input and the active result is exposed with
`aria-activedescendant` and `aria-selected`; disabled results carry `aria-disabled`; the status region
announces the count; the search row shows its focus as a 2px focus-colour underline because the rounded dialog
would clip an outer ring; the close button is 24px and 44px on coarse pointers; the page scroll is locked with
a stable scrollbar gutter while the palette is modal.

### F1 (medium, typography): heading roles on the palette text and the search input

The root set `heading-h6` for the palette and the search input used the whole `heading-h5` role (family, size,
weight and leading) for what is a text field. Same family as alert F1, alert-dialog F1, banner F1,
bottom-sheet F2, text-field F6, textarea F7, toggle-button and tag-input F4.

Status: fixed in 1.92.0. The root takes `body-base` and the input takes the `body-large` role.

### F2 (medium, component token layer): only three root tokens existed, so every surface and control colour bypassed the layer

`_core/component-tokens.json` held `root.bg`, `root.text` and `root.border`. The elevation (`elevation.5`), the
scrim (`color.bg.scrim`), the search divider (`color.border.subtle`), the search glyph
(`color.text.secondary`), the placeholder (`color.text.placeholder`), the focus underline
(`color.border.focus`), the close button ink and its hover and pressed fills (`color.action.ghost.*`), and the
result hover, selected, indicator and disabled colours (`color.bg.hover`, `color.bg.selected`,
`color.action.primary.bg`, `color.text.disabled`) were read straight from semantic roles. The input text keeps
reading `root.text`, which already holds the same value. Same class as the earlier component token findings.

Status: fixed in 1.92.0. Thirteen tokens added under `command-palette`: `root.shadow`, `root.backdrop`, `search.border`, `search.icon`,
`search.placeholder`, `search.focus`, `close.text`, `close.bg-hover`, `close.bg-active`, `item.bg-hover`,
`item.bg-selected`, `item.indicator`, `item.text-disabled`; the CSS reads
them and the spec token list is recomputed from the section.

### F3 (low, docs: states, criteria and notes): raw selectors, and contrast criteria missing

`states` printed raw selectors and left out the focus behaviour; `a11y.wcag` omitted 1.4.3, 1.4.11 and 2.4.7;
the notes did not say that focus stays in the input, that the status region announces the count, or why the
search row uses an underline.

Status: fixed in 1.92.0. Five states in prose (open, active result, disabled result, empty, focus); the list
gains 1.4.3, 1.4.11 and 2.4.7; three notes added.

## Systemic notes from this pass

- Typography: command-palette F1 joins alert, alert-dialog, banner, bottom-sheet, text-field, textarea,
  toggle-button and tag-input.
- Component token layer: command-palette F2 joins the other components whose surfaces and controls moved onto
  component tokens. Where a role already matched an existing token (input text and `root.text`), the CSS reads
  the existing token rather than adding a duplicate.
- The enhancer shares `setupDialog` with dialog, alert-dialog and bottom-sheet.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the command-palette
route and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
