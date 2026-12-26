# Atlas Design: component review notes (64)

Entry for navbar (64 of 116), reviewed 26 Dec 2026 at main `6bf13d37` (Atlas 1.102.0) and fixed in the same
pass in Atlas Design 1.103.0. The automation state carries cursor 64; next: pagination (65 of 116).

## 64. navbar (reviewed 26 Dec 2026)

Source read at main `6bf13d37`: spec in `_core/atlas.data.js`, contract `_core/contracts/navbar.json`, CSS
section 49 in `_core/atlas.css`, enhancer `_core/src/*navbar*.js` (hover-intent on fine pointers, disclosure
buttons, megamenu, mobile drawer, sticky offset on `html`, Escape returns focus), `_core/component-tokens.json`
(`navbar`: root bg, root text, submenu bg), the class registry, the four native contracts and the generated docs
entry.

Present and correct: disclosure navigation, never ARIA menu roles; the current page is marked with
aria-current and underlined as well as inked; megamenu and drawer groups are disclosure buttons with
aria-controls and hidden panels; Escape closes and returns focus, clicking outside closes; the sticky variant
publishes the sticky offset for scroll-padding; the Help slot keeps its place; collapsing waits for JS; targets
are 24px and 44px on coarse pointers below 48rem; the current and expanded states are already prose.

### F1 (medium, typography): heading-h6 on the bar text

The root set `heading-h6` size and leading for the whole bar. Same family as menu F1, menubar F1, dialog F1,
drawer F1, hover-card F1, lightbox F2, alert F1 and banner F1.

Status: fixed in 1.103.0. The root takes `body-base`.

### F2 (medium, component token layer): seventeen role colours across three surfaces

`navbar` had three tokens. Read straight from roles: the muted link ink (`color.text.on-nav-muted`), the nav
focus ring (`color.border.focus-on-nav`), the submenu and megamenu outline (`color.border.default`), the
elevation (`elevation.3`), the panel focus ring (`color.border.focus`), the panel text and title ink
(`color.text.primary`), the panel heading and description ink (`color.text.secondary`), the panel link and
link-hover inks (`color.text.link`, `color.text.link-hover`), the see-all brand ink (`color.text.brand`), the
panel divider (`color.border.subtle`), the submenu item hover and selected fills (`color.bg.hover`,
`color.bg.selected`) and the drawer item hover and selected fills (`color.bg.nav.hover`, `color.bg.nav.selected`).
The on-nav ink read `color.text.on-nav`, which the root text token already holds; the megamenu fill read
`color.bg.surface-raised`, which the existing submenu bg token holds.

Status: fixed in 1.103.0. Fifteen tokens added under `navbar`: `root.muted-text`, `root.focus`,
`panel.border`, `panel.shadow`, `panel.focus`, `panel.text`, `panel.muted`, `panel.link`, `panel.link-hover`,
`panel.brand`, `panel.divider`, `item.bg-hover`, `item.bg-selected`, `nav-item.bg-hover`,
`nav-item.bg-selected`; the bar ink reads `root-text` and the megamenu fill reads `submenu-bg`. No
`--atlas-color-*` role is left in the section and the spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): hover and focus states missing, three criteria missing

`states` covered current, expanded and the two open panels but not the hover fills and the focus rings;
`a11y.wcag` omitted 1.4.3 (text contrast), 1.4.11 (non-text contrast) and 2.4.7 (focus visible).

Status: fixed in 1.103.0. Six states in prose (current, expanded, hover, megamenu open, drawer open, focus);
the list gains 1.4.3, 1.4.11 and 2.4.7.

## Systemic notes from this pass

- Semantic path trap: `bg.nav` hover and selected are `color.bg.nav-hover` and `color.bg.nav-selected` (dots
  between bg and nav, hyphen after), not `color.bg.nav.hover`. The build rejected the wrong path at once.
- navbar is the largest role surface so far: three surfaces (bar, floating panels, drawer) in one component;
  the token names keep them apart (`root`, `panel`, `item`, `nav-item`).
- The 24px target smoke check caught a `var(var(` typo in the meter release earlier the same night; each
  component run now treats any smoke failure as blocking.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the navbar route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
