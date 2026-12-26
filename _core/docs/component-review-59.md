# Atlas Design: component review notes (59)

Entry for lightbox (59 of 116), reviewed 26 Dec 2026 at main `d83a492c` (Atlas 1.97.0) and fixed in the same
pass in Atlas Design 1.98.0. The automation state carries cursor 59; next: link (60 of 116).

## 59. lightbox (reviewed 26 Dec 2026)

Source read at main `d83a492c`: spec in `_core/atlas.data.js`, contract `_core/contracts/lightbox.json`, CSS
section 104 in `_core/atlas.css`, JS enhancer `_core/src/*lightbox*.js` (thumbnails as links, the dialog, arrows
and zoom, preloading, live counter, `atlas:change` and `atlas:zoom`), `_core/component-tokens.json`
(`lightbox`, 3 tokens), the class registry, the four native contracts and the generated docs entry.

Present and correct: CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table, three examples and events exist; thumbnails are real links with alt text so the gallery works
without JavaScript; the dark nav surface and its tested text and focus pairs; the arrow keys yield to scrolling
while zoomed; zoom limits and the first or last image are marked `aria-disabled`; focus returns to the
thumbnail on close.

### F1 (high, data: the a11y block was broken): the spec carried key names instead of values

`spec.a11y` was the array `["pattern","roles","aria","wcag","minTarget","notes"]`, so the generated contract
shipped with `role: "generic"` and `wcag: []`, and the docs page lost the pattern, the roles, the aria list,
the criteria, the target size and every note. This is the first finding of this kind in the review; it looks
like a generation slip rather than a decision.

Status: fixed in 1.98.0. `a11y` is a full object again: pattern (APG Dialog with an image viewer), roles
([dialog]), aria (aria-label, aria-labelledby, aria-live), eight WCAG criteria, the target size and six notes;
the regenerated contract now shows `role: "dialog"` and the criteria list.

### F2 (medium, typography and component token layer): heading-h6 text and role colours

The root set `heading-h6` size and leading for the viewer text. The backdrop and overlay fill
(`color.bg.scrim`), the on-nav muted and active ink (`color.text.on-nav-muted`, `color.text.on-nav`), the
focus ring (`color.border.focus-on-nav`) and the thumbnail outline and its hover colour
(`color.border.default`, `color.action.primary.bg`) were read straight from semantic roles.

Status: fixed in 1.98.0. The root takes `body-base`; six tokens added under `lightbox`: `thumb-border`,
`thumb-border-hover`, `root-backdrop`, `root-focus-ring`, `nav-text`, `nav-text-active`; the CSS reads them and
the spec token list is recomputed from the section.

### F3 (low, docs: states and guidance): raw selectors; thin Do's and Don'ts

`states` printed raw selectors for six states; `doDont` was three lines each.

Status: fixed in 1.98.0. Six states in prose (open, zoomed, loading, error, disabled, focus); Do's and Don'ts
add the dialog name and the live region.

## Systemic notes from this pass

- The a11y array is a new failure mode worth guarding in the build: a spec `a11y` that is not an object with a
  pattern should fail validation rather than pass through as key names.
- Typography: lightbox F2 joins dialog, drawer, hover-card, alert-dialog, bottom-sheet, alert, banner,
  text-field, textarea, toggle-button and tag-input.
- Component token layer: lightbox F2 brings the last overlay component onto component tokens.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the lightbox route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
