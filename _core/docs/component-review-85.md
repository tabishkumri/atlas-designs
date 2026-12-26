# Atlas Design: component review notes (85)

Entry for tour (85 of 116, index 81 in the contract order), reviewed 27 Dec 2026 at main `51870792`
(Atlas 1.123.0) and fixed in the same pass in Atlas Design 2.24 (the first release on the owner's scheme:
1.124 shows as 2.24). The automation state carries cursor 85; next: tree-view (86 of 116).

## 85. tour (reviewed 27 Dec 2026)

Source read at main `51870792`: spec in `_core/atlas.data.js`, contract `_core/contracts/tour.json`, CSS
section 105 in `_core/atlas.css`, the enhancer (one step popover at a time, spotlight and scrim in the top layer,
positioning, focus trap, Escape, progress dots), `_core/component-tokens.json` (`tour`: card bg, card text, body
text), the class registry, the four native contracts and the generated docs entry.

Present and correct: the authored steps stay in a hidden list; one step shows at a time in a manual popover
(role="dialog") in the top layer, so it sits above open dialogs and drawers; the scrim catches pointer events so
the page behind cannot be operated; the spotlight is a transparent box whose huge outline paints the dim around
the target, and it hides when a step has no target; a centred card when there is no target; the current dot is
filled and stretched, not colour alone; focus management, Escape and progress text; motion only when allowed.

### F1 (medium, typography): the card text sat on the heading-h6 role

The card set `heading-h6` size and leading (the same 14/22 as body-base). The title keeps the heading-h5 role,
which is right for a title.

Status: fixed in 2.24. The card takes `body-base` size and leading.

### F2 (medium, component token layer): nine role reads across scrim, card, dots and footer

`_core/component-tokens.json` held the card fill, card ink and body ink. Read straight from roles: the scrim
(`color.bg.scrim`), the spotlight outline (`color.border.focus-on-inverse`), the card outline
(`color.border.default`), the card top accent and the current dot outline and fill (`color.action.primary.bg`),
the card lift (`elevation.4`), the dot outline and completed dot fill (`color.border.strong`), the footer divider
(`color.border.subtle`), the title ink (`color.text.primary`, the card ink value) and the count ink
(`color.text.secondary`, the body ink value).

Status: fixed in 2.24. Seven tokens added under `tour`: `scrim`, `spotlight-border`, `card-border`, `accent`,
`card-shadow` (type shadow, `{elevation.4}`), `dot-border`, `footer-border`; the title and count read `card-text`
and `body-text` (one token per value); no `--atlas-color-*` or elevation token is left in the section and the
spec token list is recomputed from the section.

### F3 (low, docs: states and criteria): selector-only states, two criteria missing

`states` led with the selector strings `.atlas-tour__dot[aria-current=step]`, `.atlas-tour__dot[data-state=done]`,
`.atlas-tour__card[data-centered]` and `:focus-visible`, and left out the spotlight and the placed and motion
behaviour. `a11y.wcag` omitted 1.4.3 and 1.4.11.

Status: fixed in 2.24. Six prose states: current step, completed step, centred (no target), spotlight, placed and
motion, focus; the list gains 1.4.3 and 1.4.11.

## Systemic notes from this pass

- Version scheme: the owner's rule from 27 Dec 2026 is applied here for the first time. `_core/build.mjs` and
  `_core/crawl.mjs` now accept a two-part version (2.24), so the trailing .0 patch is gone from the build, the
  audits, the site meta and the kit filename alike.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the tour route and the
seven-width Firefox run on the Mac; the CI run on the release commit is green.
