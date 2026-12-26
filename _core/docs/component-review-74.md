# Atlas Design: component review notes (74)

Entry for sidenav (74 of 116, index 70 in the contract order), reviewed 26 Dec 2026 at main `4b68a60f`
(Atlas 1.112.0) and fixed in the same pass in Atlas Design 1.113.0. The automation state carries cursor 74; next:
skeleton (75 of 116).

## 74. sidenav (reviewed 26 Dec 2026)

Source read at main `4b68a60f`: spec in `_core/atlas.data.js`, contract `_core/contracts/sidenav.json`, CSS
section 50 in `_core/atlas.css`, the enhancer (group toggles with aria-expanded, collapse toggle with an event),
`_core/component-tokens.json` (`sidenav`: root bg, root text, root border), the class registry, the four native
contracts and the generated docs entry.

Present and correct: native links in nested lists with disclosure buttons for groups; the current page is shape,
position and ink (selected fill, edge bar, primary ink); the group chevron rotates from the logical direction and
stops under reduced motion; collapsed mode narrows to an icon rail and keeps labels for assistive tech;
`prefers-reduced-motion` handled; coarse pointers get 44px rows; sticky mode adds its own scroll.

### F1 (medium, typography): the sidenav text sits on a heading role

The root set `heading-h6` size and leading, though it styles navigation links, not a heading.

Status: fixed in 1.113.0. The root takes `body-base` size and leading.

### F2 (medium, component token layer): five role reads across the links

`_core/component-tokens.json` held the sidenav fill, ink and border. Read straight from roles: the link ink
(`color.text.secondary`), hover fill (`color.bg.hover`), hover and current ink (`color.text.primary`, the root
ink value), current fill (`color.bg.selected`) and the current edge bar (`color.action.primary.bg`).

Status: fixed in 1.113.0. Four tokens added under `sidenav`: `item.text`, `item.bg-hover`, `item.bg-current`,
`item.indicator`; hover and current ink read `root-text` (one token per value); no `--atlas-color-*` role is left
in the section and the spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): bare state names, two criteria missing

`states` was the list `["current","group open","collapsed"]`, not prose, and left out hover and focus.
`a11y.wcag` listed 1.4.1, 2.1.1, 2.4.1, 2.4.8 and 2.5.8 but not 1.4.3 (text contrast) or 2.4.7 (focus visible).

Status: fixed in 1.113.0. Five states in prose: current, group open, collapsed, hover, focus; the list gains
1.4.3 and 2.4.7.

## Systemic notes from this pass

- sidenav, navbar and navigation-rail are three takes on the same vertical navigation; sidenav alone had no
  explicit focus ring rule in its section (the link base supplies it). Worth a shared note if a fourth appears.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the sidenav route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
