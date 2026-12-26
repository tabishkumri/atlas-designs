# Atlas Design: component review notes (73)

Entry for navigation-rail (73 of 116), reviewed 26 Dec 2026 at main `7071948a` (Atlas 1.111.0) and fixed in the
same pass in Atlas Design 1.112.0. The automation state carries cursor 73; next: sidenav (74 of 116).

Note on the cursor: entries 65 to 72 had drifted from the index order (navigation-rail 65 was skipped while
pagination, popover, progress and progress-circle were taken, then password-field, radio-group, range-slider and
rating, which had already been reviewed as 28 to 33, were revisited). From here the cursor follows
`_core/contracts/index.json` strictly: next is sidenav (70 in the index).

## 73. navigation-rail (reviewed 26 Dec 2026)

Source read at main `7071948a`: spec in `_core/atlas.data.js`, contract `_core/contracts/navigation-rail.json`,
CSS section 92 in `_core/atlas.css`, the enhancer (roving focus, toggle aria-expanded, disabled items),
`_core/component-tokens.json` (`navigation-rail`: nav-rail bg, nav-rail text, badge bg), the class registry, the
four native contracts and the generated docs entry.

Present and correct: a vertical `<nav>` of destinations with icon above a short label; the active state is shape
and position (icon pill, edge bar, darker ink), not colour alone; expanded width animates and stops under reduced
motion; the toggle chevron rotates 180 degrees and mirrors in the inline direction; the badge ring matches the
rail surface and its count is real text with tabular numerals; the icons-only variant hides the label visually but
keeps it for assistive tech and names items with tooltips; sticky mode adds its own scroll; targets are 44px
minimum.

### F1 (medium, typography): expanded rail text on a heading role, badge leading on display-large

The expanded rail set `heading-h6` size and leading for its items, and the badge set a body-small size with the
display-large leading.

Status: fixed in 1.112.0. Expanded rail items take `body-base` size and leading; the badge takes
`body-small-leading`.

### F2 (medium, component token layer): eleven role reads across the rail, item and badge

`_core/component-tokens.json` held the rail fill, rail ink and badge fill. Read straight from roles: the edge
border (`color.border.default`), the heading ink and item ink (`color.text.secondary`, the same value the rail
ink token holds), hover fill and ink (`color.bg.hover`, `color.text.primary`), disabled ink (`color.text.disabled`),
current ink (`color.text.primary`) and current pill fill (`color.bg.selected`), the edge bar
(`color.action.primary.bg`), the badge ring (`color.bg.surface`, the rail fill value), the badge count ink
(`color.status.danger.solid-text`), and the info badge fill and ink (`color.status.info.solid-bg`,
`color.status.info.solid-text`).

Status: fixed in 1.112.0. Nine tokens added under `navigation-rail`: `border`, `item.text-hover`,
`item.bg-hover`, `item.text-disabled`, `item.bg-current`, `item.indicator`, `badge.text`, `badge.info-bg`,
`badge.info-text`; the heading, base item ink and badge ring read the existing rail ink and rail fill tokens
(one token per value); no `--atlas-color-*` role is left in the section and the spec token list is recomputed
from the section.

### F3 (low, docs: states and criteria): selector-only state names, one criterion missing

`states` were the bare selector names `[aria-current]`, `[aria-disabled=true]`, `[data-state=expanded]`,
`:hover`, `:focus-visible`, and left out the icons-only variant. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 1.112.0. Six states in prose: current, disabled, expanded, hover, focus, icons only; the list
gains 1.4.3.

## Systemic notes from this pass

- The cursor drift is fixed here: `component-review.md` now names sidenav (index 70) as next and follows the
  index order from now on.
- navigation-rail repeats the navbar pattern (icon pill, edge bar, expanded rail) with its own tokens; the two
  could share names if a third rail-like component appears.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the navigation-rail route
and the seven-width Firefox run on the Mac; the CI run on the release commit is green.
