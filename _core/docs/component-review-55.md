# Atlas Design: component review notes (55)

Entry for dialog (55 of 116), reviewed 26 Dec 2026 at main `59c957bf` (Atlas 1.93.0) and fixed in the same pass
in Atlas Design 1.94.0. The automation state carries cursor 55; next: disclosure (56 of 116).

## 55. dialog (reviewed 26 Dec 2026)

Source read at main `59c957bf`: spec in `_core/atlas.data.js`, contract `_core/contracts/dialog.json`, CSS
section 31 in `_core/atlas.css`, JS enhancer `_core/src/*dialog*.js` (the shared dialog helper: initial focus,
Escape through `atlas:beforeclose`, light dismiss opt-in, focus return), `_core/component-tokens.json`
(`dialog`, 9 tokens), the class registry, the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and examples exist; the surface, overlay, elevation, body padding and four tone accents already
come through component tokens; header and footer sit outside the scrolling body so focused controls are never
hidden (2.4.11); the narrow breakpoint turns the footer into a column; the motion block drops transforms for
reduced motion; the close button is 24px and 44px on coarse pointers; light dismiss is opt-in and footer
submits route through `requestClose` so `atlas:beforeclose` can veto.

### F1 (medium, typography): heading-h6 on the dialog text and the pull-quote role on the title

The root set `heading-h6` size and leading and the title used the `quote` role (18/24, weight 400) although it
is an `h2`. Same as alert-dialog F1, bottom-sheet F2, alert F1 and banner F1.

Status: fixed in 1.94.0. The root takes `body-base`; the title takes `heading-h5` (size, leading, tracking and
weight).

### F2 (medium, component token layer): the outlines and inks bypassed the layer

`_core/component-tokens.json` held the surface, overlay, elevation, body padding and tone accents. The root
outline (`color.border.default`), the flat outline (`color.border.strong`), the text ink
(`color.text.primary`), the body ink (`color.text.secondary`), the close button ink and its hover and pressed
fills (`color.action.ghost.*`) and the four tone title inks (`color.status.*.text`) were read straight from
semantic roles.

Status: fixed in 1.94.0. Eleven tokens added under `dialog`: `surface.root-border`, `surface.flat-border`,
`surface.text`, `body.text`, `close.text`, `close.bg-hover`, `close.bg-active`, `tone-info-text`,
`tone-success-text`, `tone-warning-text`, `tone-danger-text`; the CSS reads them and the spec token list is
recomputed from the section.

### F3 (low, docs: states and criteria): raw selectors and three criteria missing

`states` printed raw selectors and did not mention the flat appearance; `a11y.wcag` omitted 1.4.3, 1.4.11 and
2.4.7.

Status: fixed in 1.94.0. Four states in prose (open, modal, focus, flat); the list gains 1.4.3, 1.4.11 and
2.4.7.

## Systemic notes from this pass

- Typography: dialog F1 joins alert-dialog, bottom-sheet, alert, banner, text-field, textarea, toggle-button
  and tag-input.
- Component token layer: dialog F2 closes the gap in a component that already had nine tokens; the remaining
  ones were the roles the first pass had not reached.
- The enhancer shares `setupDialog` and `requestClose` with alert-dialog, bottom-sheet and command-palette.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the dialog route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
