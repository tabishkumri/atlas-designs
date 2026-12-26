# Atlas Design: component review notes (81)

Entry for toc (81 of 116, index 77 in the contract order), reviewed 26 Dec 2026 at main `98feab7b`
(Atlas 1.119.0) and fixed in the same pass in Atlas Design 1.120.0. The automation state carries cursor 81; next:
toggletip (82 of 116).

## 81. toc (reviewed 26 Dec 2026)

Source read at main `98feab7b`: spec in `_core/atlas.data.js`, contract `_core/contracts/toc.json`, CSS section
88 in `_core/atlas.css`, the scrollspy enhancer (IntersectionObserver setting aria-current="location"), the
component tokens (`toc`: root text, list border, title text), the class registry, the four native contracts and
the generated docs entry.

Present and correct: a nav of nested lists of in-page links; the current mark is shape, fill and ink (rail bar,
selected fill, primary ink), not colour alone; the rail hairline sits on the list and the link bar overlaps it
with a negative margin; focus ring inset; the collapsible wrapper is a native details and the summary hides above
64rem; sticky pins below the top edge and scrolls inside itself; the summary chevron is a clipped shape that
flips when open.

### F1 (medium, typography and token layer): heading role on the large size, role colours on fills and borders

The large size set `heading-h6` size and leading (the same 14/22 as body-base). Read straight from roles: the
boxed border and summary border (`color.border.default`, the list border token value), the boxed fill
(`color.bg.surface`), the link ink (`color.text.secondary`, the root text value), the hover fill
(`color.bg.hover`), hover and current ink (`color.text.primary`, the title text value), the current bar
(`color.action.primary.bg`) and the current fill (`color.bg.selected`).

Status: fixed in 1.120.0. The large size takes `body-base` size and leading. Four tokens added under `toc`:
`boxed-bg`, `link-hover-bg`, `link-indicator`, `link-current-bg`; the rest read the existing root text, title text
and list border tokens (one token per value); no `--atlas-color-*` role is left in the section and the spec token
list is recomputed from the section.

### F2 (low, docs: states and criteria): selector-only state descriptions, one criterion missing

Each state's `how` was a bare selector (`[aria-current=location]`, `:hover`, `:focus-visible`,
`.atlas-toc__details:not([open])`) and left out the variants. `a11y.wcag` omitted 1.4.3 (text contrast).

Status: fixed in 1.120.0. Five prose states: current, hover, focus, collapsed, variants; the list gains 1.4.3.

## Systemic notes from this pass

- toc reuses the nav-rail pattern (rail line, current bar, selected fill) with its own tokens; the numbers match
  navbar and navigation-rail for the current bar.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the toc route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
