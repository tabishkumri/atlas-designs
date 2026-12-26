# Atlas Design: component review notes (51)

Entry for bottom-sheet (51 of 116), reviewed 26 Dec 2026 at main `dccd4be4` (Atlas 1.89.0) and fixed in the
same pass in Atlas Design 1.90.0. The automation state carries cursor 51; next: breadcrumb (52 of 116).

## 51. bottom-sheet (reviewed 26 Dec 2026)

Source read at main `dccd4be4`: spec in `_core/atlas.data.js`, contract `_core/contracts/bottom-sheet.json`,
CSS section 100 in `_core/atlas.css`, JS enhancer `_core/src/*bottom-sheet*.js` (triggers through
`data-atlas-sheet`, modal through the shared dialog helper, non-modal Escape, drag to resize or dismiss, snap
points with a keyboard handle button, a scrollable body given `tabindex="0"` when it holds nothing focusable),
`_core/component-tokens.json` (`bottom-sheet`, 3 tokens), the class registry, the four native contracts and the
generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and three examples exist; the modal sheet uses `showModal()` (focus trap, inert page, Escape,
top layer) and the non-modal variant keeps the page usable with Escape handled in script; the drag is never
the only dismissal and the snap handle is a button with Arrow, Home and End support; safe-area insets pad the
header, body and footer; the footer-less body clears the home indicator; from 48rem the sheet becomes a centred
dialog and the handle hides; the close button is 24px and 44px on coarse pointers; the reduced-motion block
keeps only opacity.

### F1 (medium, component token layer): only three root tokens existed, so every surface and control colour bypassed the layer

`_core/component-tokens.json` held `root.bg`, `root.text` and `root.border`. The scrim
(`color.bg.scrim`), both elevations (`elevation.5` modal, `elevation.4` docked), the handle bar
(`color.border.strong`) and its hover fill (`color.bg.hover`), the body ink (`color.text.secondary`), the
footer divider (`color.border.subtle`) and the close button ink, hover and pressed fills
(`color.action.ghost.text`, `bg-hover`, `bg-active`) were read straight from semantic roles. Same class as
bottom-navigation F1, banner F2, alert F2, alert-dialog F2, accordion F1, time-picker F5, textarea F5,
text-field F5, tag-input F5, toggle-button F2.

Status: fixed in 1.90.0. Ten tokens added under `bottom-sheet`: `root.shadow`, `root.shadow-docked`,
`root.backdrop`, `handle.bar`, `handle.bg-hover`, `body.text`, `footer.border`, `close.text`,
`close.bg-hover`, `close.bg-active`; the CSS reads them and the spec token list is recomputed from the section.

### F2 (medium, typography): heading-h6 on the sheet body and the pull-quote role on the title

The root set `heading-h6` size and leading for the whole sheet and the title used the `quote` role (18/24,
weight 400) although it is an `h2`. Same as alert-dialog F1 and alert F1.

Status: fixed in 1.90.0. The root takes `body-base`; the title takes `heading-h5` (size, leading, tracking and
weight).

### F3 (low, docs: states): four raw selectors

`states` printed bare selectors (`[open]`, `:modal`, `[data-dragging]`, `:focus-visible`) rather than what
each state does.

Status: fixed in 1.90.0. Four states in prose: open (column layout, centred from 48rem), modal (scrim, scroll
lock, heavier elevation for non-modal), dragging (grabbing cursor, easing off), focus (inset ring on the
handle, shared ring on the close button).

### F4 (low, accessibility metadata and notes): contrast criteria and two behaviour notes missing

`a11y.wcag` listed ten criteria and omitted 1.4.3 (text contrast) and 1.4.11 (the handle bar and close
outline). The notes did not say that a scrolling body with nothing focusable takes `tabindex="0"`, nor that the
snap handle exposes its height through `aria-valuetext` and `aria-controls`. The Don'ts did not mention the
keyboard handle and the hints did not name `data-atlas-close` or the `atlas:snap` event.

Status: fixed in 1.90.0. The list gains 1.4.3 and 1.4.11; two notes cover the scrollable-body tabindex and the
handle reporting; the Don'ts and hints are expanded.

## Systemic notes from this pass

- Typography: bottom-sheet F2 joins alert-dialog F1, alert F1, banner F1, text-field F6, textarea F7,
  toggle-button and tag-input F4.
- Component token layer: bottom-sheet F1 joins the other components whose surfaces and controls moved onto
  component tokens; its `root.shadow` and `root.shadow-docked` carry shadow values like alert-dialog's.
- The enhancer shares `setupDialog` and `openDialog$1` with dialog and alert-dialog; changes there affect all.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the bottom-sheet route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
