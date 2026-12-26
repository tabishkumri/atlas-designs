# Atlas Design: component review notes (82)

Entry for toggletip (82 of 116, index 78 in the contract order), reviewed 26 Dec 2026 at main `6983cf0e`
(Atlas 1.120.0) and fixed in the same pass in Atlas Design 1.121.0. The automation state carries cursor 82; next:
toolbar (83 of 116).

## 82. toggletip (reviewed 26 Dec 2026)

Source read at main `6983cf0e`: spec in `_core/atlas.data.js`, contract `_core/contracts/toggletip.json`, CSS
section 36 in `_core/atlas.css`, the enhancer (opens the content as a popover, positions it, sets data-placed,
toggles aria-expanded), `_core/component-tokens.json` (`toggletip`: content bg, content text, trigger text), the
class registry, the four native contracts and the generated docs entry.

Present and correct: an info button that opens a short status message; works for touch, keyboard and screen
readers; the content is a popover in the top layer so it is not clipped, with a placed flag so it never flashes
at the wrong spot; fade-in only when motion is allowed; a no-popover fallback keyed on data-state; 24px trigger
and 44px on coarse pointers; the visible focus ring comes from the shared button base.

### F1 (medium, component token layer): trigger fills, content outline and lift read roles

`_core/component-tokens.json` held the content fill, content ink and trigger ink. Read straight from roles: the
trigger hover fill (`color.action.ghost.bg-hover`), the open and pressed fill (`color.action.ghost.bg-active`),
the content outline (`color.border.default`) and the content lift (`elevation.3`).

Status: fixed in 1.121.0. Four tokens added under `toggletip`: `trigger.bg-hover`, `trigger.bg-active`,
`content.border`, `content.shadow` (type shadow, `{elevation.3}`); no `--atlas-color-*` or elevation token is left
in the section and the spec token list is recomputed from the section.

### F2 (low, docs: states and criteria): selector-only state, two criteria missing

`states` was the single entry `open` with `[aria-expanded=true]`; hover, pressed, placed, motion and the popover
fallback were not described. `a11y.wcag` omitted 1.4.3 and 2.4.7.

Status: fixed in 1.121.0. Five prose states: open, hover and pressed, placed, motion, fallback; the list gains
1.4.3 and 2.4.7.

## Systemic notes from this pass

- toggletip, popover and tooltip share the popover-plus-placement model; toggletip is the only one with its own
  shadow token so far.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the toggletip route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
