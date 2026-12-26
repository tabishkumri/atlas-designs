# Atlas Design: component review notes (62)

Entry for menubar (62 of 116), reviewed 26 Dec 2026 at main `c26962b3` (Atlas 1.100.0) and fixed in the same
pass in Atlas Design 1.101.0. The automation state carries cursor 62; next: meter (63 of 116).

## 62. menubar (reviewed 26 Dec 2026)

Source read at main `c26962b3`: spec in `_core/atlas.data.js`, contract `_core/contracts/menubar.json`, CSS
section 82 in `_core/atlas.css`, JS enhancer `_core/src/*menubar*.js` (roving tabindex, arrows between triggers,
typeahead, submenus through the menu component, `--_dir` aware), `_core/component-tokens.json` (`menubar`, 3
tokens), the class registry, the four native contracts and the generated docs entry.

Present and correct: one tab stop (roving tabindex) and Tab leaves the bar; `role="none"` wrappers use
display: contents; the open trigger is filled and underlined, so it is not marked by colour alone; disabled
triggers stay focusable; small and large sizes set the control height; the bar wraps; the target is 24px and
44px on coarse pointers; the docs are clear that this is for application commands, never site navigation.

### F1 (low, typography): heading-h6 on the bar text, small size without a leading

The root set `heading-h6` size and leading for the bar text and `[data-size="sm"]` set only the body-small size.
Same family as menu F1, dialog F1, drawer F1, hover-card F1, alert F1 and banner F1.

Status: fixed in 1.101.0. The root takes `body-base`; the small size takes `body-small-leading`.

### F2 (low, component token layer): trigger fills and inks read roles

`_core/component-tokens.json` held only the bar fill, text and border. The trigger hover fill
(`color.bg.hover`), the open trigger fill (`color.bg.selected`), the open underline
(`color.action.primary.bg`) and the disabled ink (`color.text.disabled`) were read straight from semantic roles.
The trigger ink reads `color.text.primary` (the root text token) and the separator border reads
`color.border.default` (the root border token), so both now use the tokens already there.

Status: fixed in 1.101.0. Four tokens added under `menubar`: `item.bg-hover`, `item.bg-selected`,
`item.indicator`, `item.text-disabled`; the CSS reads them and the spec token list is recomputed from the
section.

### F3 (low, docs: states and criteria): hover missing from states, two criteria missing

`states` printed `[aria-expanded=true]`, `[aria-disabled=true]`, `:focus-visible` and left out the hover fill;
`a11y.wcag` omitted 1.4.3 (text contrast) and 1.4.11 (non-text contrast).

Status: fixed in 1.101.0. Four states in prose (hover, open, disabled, focus); the list gains 1.4.3 and
1.4.11.

## Systemic notes from this pass

- menubar and menu share the trigger rules; after the 1.100.0 menu review both read component tokens, but their
  token names differ (menu `item.bg-hover`, menubar `item.bg-hover` as well — same shape, separate values).
- Typography: menubar F1 joins menu, dialog, drawer, hover-card, lightbox, alert-dialog, bottom-sheet, alert,
  banner, text-field, textarea, toggle-button and tag-input.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the menubar route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
