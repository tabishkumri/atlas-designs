# Atlas Design: component review notes (91)

Entry for carousel (91 of 116, index 87 in the contract order), reviewed 27 Dec 2026 at main `67bddc95`
(Atlas 2.29) and fixed in the same pass in Atlas Design 2.30. The automation state carries cursor 91; next:
chart-frame (92 of 116).

## 91. carousel (reviewed 27 Dec 2026)

Source read at main `67bddc95`: spec in `_core/atlas.data.js`, contract `_core/contracts/carousel.json`, CSS
section 68 in `_core/atlas.css`, the enhancer (readiness flag, Prev/Next wiring, aria-disabled at the ends,
inert on slides less than 60% visible, live status), `_core/component-tokens.json` (`carousel`: button bg and
text, status text), the class registry, the four native contracts and the generated docs entry.

Present and correct: scroll-snap with mandatory snapping and one scroll-snap-stop per slide; no auto-rotation;
Prev and Next are required and stay hidden until JS can wire them, with the native scroll and focusable viewport
working without JS; aria-disabled at the ends; slides less than 60% visible take inert; the viewport takes the
focus ring and scrolls with the arrow keys; smooth scrolling only when motion is allowed; 44px buttons on
coarse pointers; per-view sizes fall back to one full-width slide in a narrow container.

### F1 (medium, component token layer): five role reads on the button states

Read straight from roles: `color.action.secondary.border` (outline), `color.action.secondary.bg-hover` and
`bg-active` (hover and press), `color.text.disabled` and `color.bg.disabled` (disabled Prev and Next).

Status: fixed in 2.30. Five tokens added under `carousel`: `button-border`, `button-bg-hover`, `button-bg-active`,
`button-text-disabled`, `button-bg-disabled`; no `--atlas-color-*` role is left in the section and the spec
token list is recomputed from the section.

### F2 (low, typography): the status line set a size with no leading

The status line set `body-small` size and no line-height.

Status: fixed in 2.30. It takes `body-small-leading`.

### F3 (low, docs: states and criteria): selector-only states, two criteria missing

`states` used selector fragments for ready, disabled, off-screen and focus and left out per-view. `a11y.wcag`
omitted 1.4.3 (text contrast) and 2.4.7 (focus visible).

Status: fixed in 2.30. Five prose states: ready, disabled, off-screen, focus, per-view; the list gains 1.4.3
and 2.4.7.

## Systemic notes from this pass

- carousel used the secondary action pair directly on its own buttons; those now sit on carousel tokens like
  every other cut of the action pair.

## Proof

Rebuilt with `node _core/build.mjs` and checked with `node _core/build.mjs --check`, DTCG schema good fixture
and export, `node _core/lifecycle-proof.mjs`, `node --check _core/atlas.js`, validator good passes and bad exits
1, `node _core/smoke.mjs --harness`, Firefox and WebKit smoke on all 134 routes, axe on the carousel route and
the seven-width Firefox run on the Mac; the CI run on the release commit is green.
