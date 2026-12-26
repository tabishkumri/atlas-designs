# Atlas Design: component review notes (50)

Entry for bottom-navigation (50 of 116), reviewed 26 Dec 2026 at main `5d42ca2d` (Atlas 1.88.0) and fixed in the
same pass in Atlas Design 1.89.0. The automation state carries cursor 50; next: bottom-sheet (51 of 116).

## 50. bottom-navigation (reviewed 26 Dec 2026)

Source read at main `5d42ca2d`: spec in `_core/atlas.data.js`, contract
`_core/contracts/bottom-navigation.json`, CSS section 81 in `_core/atlas.css`, JS enhancer
`_core/src/*bottom-nav*.js`, `_core/component-tokens.json` (`bottom-navigation`, 3 tokens), the class registry,
the four native contracts and the generated docs entry.

Present and correct: spec, CSS section, enhancer, core and four native contracts, class registry, docs entry,
keyboard table and three examples exist; the active destination is shown by a bar, a pill and darker ink
(shape, not colour alone); the focus ring sits inside the item so the edge-to-edge bar does not clip it; the
safe-area inset and `viewport-fit` note are present; the fixed bar sets scroll padding and the fab offset
(2.4.11); the `data-hide-at` breakpoints reset the offset; below `sm` labels wrap instead of truncating to
"Rep..."; the item target is 64px tall and at least the 44px tap target on coarse pointers.

### F1 (medium, component token layer): only three tokens existed, so the colours of every state bypassed the layer

`_core/component-tokens.json` held `bottom-nav.bg`, `bottom-nav.text` and `badge.bg`. The active ink
(`color.text.primary`), the top border (`color.border.default`), the indicator bar
(`color.action.primary.bg`), the whole nav surface set (`color.bg.nav`, `color.text.on-nav-muted`,
`color.text.on-nav`, `color.border.focus-on-nav`), the hover fill (`color.bg.hover`), the selected pill
(`color.bg.selected`) and the badge ink (`color.status.danger.solid-text`, plus the info tone's
`color.status.info.solid-bg` / `solid-text`) were read straight from semantic roles. Same class as banner F2,
alert F2, alert-dialog F2, accordion F1, time-picker F5, textarea F5, text-field F5, tag-input F5,
toggle-button F2.

Status: fixed in 1.89.0. Twelve tokens added under `bottom-navigation`: `text-active`, `border`, `indicator`, `nav-bg`, `nav-text`,
`nav-text-active`, `nav-focus-ring`, `hover-bg`, `selected-bg`, `badge-text`, `badge-info-bg`, `badge-info-text`;
the nav indicator reads `nav-text-active` because the build keeps one token per value. The CSS reads them and the
spec token list is recomputed from the section.

### F2 (medium, typography): the badge line height borrowed the display-large leading

The badge centred its count with `--atlas-typography-display-large-leading` (a display role, 44px) inside a
16px box, a geometry hack unrelated to the badge's own `body-small` size.

Status: fixed in 1.89.0. The badge reads the `body-small` leading, the same role its font size uses; the flex
centring does the rest.

### F3 (low, docs: states): four raw selectors

`states` printed bare selectors (`[aria-current]`, `:hover`, `:focus-visible`, a badge attribute selector)
instead of saying what each state looks like.

Status: fixed in 1.89.0. Four states in prose: current (ink, bar, pill), hover (surface fill or underline on
the nav surface), focus (inset ring, on-nav focus colour on the nav surface), badge (ring, dot variant).

### F4 (low, accessibility metadata): contrast and focus criteria missing, and the link-versus-tablist note

`a11y.wcag` listed 1.3.1, 1.4.11, 2.4.1, 2.4.4, 2.4.11, 2.5.8 and 4.1.2 and omitted 1.4.3 (text contrast) and
2.4.7 (focus visible). The notes did not say that the items are links so Tab visits each and arrow keys do not
move between them, nor what `data-atlas-select="off"` does.

Status: fixed in 1.89.0. The list gains 1.4.3 and 2.4.7; two notes cover the link behaviour and the selection
hook.

### F5 (low, docs: guidance): thin Don'ts and hints

`doDont.dont` had three lines, the hints did not name the nav surface variant, the dot badge or `data-contain`.

Status: fixed in 1.89.0. Do's and Don'ts add the aria-label and badge text alternative and the tablist
warning; the hints name `data-contain`, `data-variant="nav"` and `data-variant="dot"`.

## Systemic notes from this pass

- Component token layer: bottom-navigation F1 joins the other components whose states and surfaces moved onto
  component tokens.
- Typography: bottom-navigation F2 is a borrowed display role, the same pattern as the quote-role margins in
  alert, alert-dialog and banner.
- `--atlas-bottom-nav-offset` is read by fab; the `data-hide-at` resets keep both in step.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the bottom-navigation
route and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
