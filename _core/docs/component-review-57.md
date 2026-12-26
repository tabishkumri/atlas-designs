# Atlas Design: component review notes (57)

Entry for drawer (57 of 116), reviewed 26 Dec 2026 at main `7149d125` (Atlas 1.95.0) and fixed in the same
pass in Atlas Design 1.96.0. The automation state carries cursor 57; next: hover-card (58 of 116).

## 57. drawer (reviewed 26 Dec 2026)

Source read at main `7149d125`: spec in `_core/atlas.data.js`, contract `_core/contracts/drawer.json`, CSS
section 33 in `_core/atlas.css`, JS enhancer `_core/src/*drawer*.js` (the modal dialog path through the shared
dialog helper, the non-modal popover), `_core/component-tokens.json` (`drawer`, 3 tokens), the class registry,
the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and two examples exist; `data-side` is logical (start, end, block-end) and the slide uses
`--_dir`; the non-modal drawer is a popover and not a dialog; modal scroll lock; reduced motion keeps only
opacity; the close button is 24px and 44px on coarse pointers; a no-popover fallback hides the closed popover.

### F1 (medium, typography): heading-h6 on the drawer text and the pull-quote role on the title

The root set `heading-h6` size and leading and the title used the `quote` role (18/24, weight 400) although it
is an `h2`. Same as dialog F1, alert-dialog F1, bottom-sheet F2, alert F1 and banner F1.

Status: fixed in 1.96.0. The root takes `body-base`; the title takes `heading-h5` (size, leading, tracking and
weight).

### F2 (medium, component token layer): the elevation, scrim and inks bypassed the layer

`_core/component-tokens.json` held only the root fill, text and border. The elevation (`elevation.5`), the
scrim (`color.bg.scrim`), the body ink (`color.text.secondary`), the footer divider
(`color.border.subtle`) and the close button ink and its hover and pressed fills
(`color.action.ghost.*`) were read straight from semantic roles.

Status: fixed in 1.96.0. Seven tokens added under `drawer`: `root.shadow`, `root.backdrop`, `body.text`,
`footer.border`, `close.text`, `close.bg-hover`, `close.bg-active`; the CSS reads them and the spec token list
is recomputed from the section.

### F3 (low, docs: states and criteria): raw selector and three criteria missing

`states` printed `[open], :popover-open` only; `a11y.wcag` omitted 1.4.3, 1.4.11 and 2.4.7.

Status: fixed in 1.96.0. Four states in prose (open, modal, focus, motion); the list gains 1.4.3, 1.4.11 and
2.4.7.

## Systemic notes from this pass

- Typography: drawer F1 joins dialog, alert-dialog, bottom-sheet, alert, banner, text-field, textarea,
  toggle-button and tag-input.
- Component token layer: drawer F2 joins dialog F2 and bottom-sheet F1; the overlay components now all carry
  their elevations, scrims and close buttons on component tokens.
- The modal path shares the dialog helper; the non-modal path is a popover, so it has no scrim.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the drawer route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
